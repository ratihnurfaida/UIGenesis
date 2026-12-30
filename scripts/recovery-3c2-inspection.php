<?php

// Read-only fingerprints. Only counts and hashes leave the process.
function recoveryFingerprint(PDO $pdo): array
{
    $rows = static fn (string $sql) => $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC);
    $tables = $rows("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME");
    $data = [];
    foreach ($tables as $table) {
        $name = $table['TABLE_NAME'];
        if (! preg_match('/^[a-zA-Z0-9_]+$/', $name)) { throw new RuntimeException('invalid table'); }
        $columns = $rows("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=".$pdo->quote($name)." ORDER BY ORDINAL_POSITION");
        $names = array_column($columns, 'COLUMN_NAME');
        if ($name === 'user_drafts') { $names = array_values(array_diff($names, ['project_id', 'revision'])); }
        $select = implode(',', array_map(static fn ($n) => "`".$n."`", $names));
        $where = $name === 'migrations' ? " WHERE migration <> '2026_12_17_000000_add_multiple_draft_links_and_revision'" : '';
        $hashes = [];
        foreach ($rows("SELECT $select FROM `$name`".$where) as $row) { $hashes[] = hash('sha256', serialize($row)); }
        sort($hashes, SORT_STRING);
        $data[$name] = ['count' => count($hashes), 'hash' => hash('sha256', implode('', $hashes))];
    }
    $scope = "TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('user_drafts','projects','project_versions','migrations')";
    $columns = $rows("SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE,COLUMN_DEFAULT,EXTRA,COLLATION_NAME FROM information_schema.COLUMNS WHERE $scope ORDER BY TABLE_NAME,ORDINAL_POSITION");
    $indexes = $rows("SELECT TABLE_NAME,INDEX_NAME,NON_UNIQUE,SEQ_IN_INDEX,COLUMN_NAME FROM information_schema.STATISTICS WHERE $scope ORDER BY TABLE_NAME,INDEX_NAME,SEQ_IN_INDEX");
    $foreign = $rows("SELECT k.TABLE_NAME,k.CONSTRAINT_NAME,k.COLUMN_NAME,k.REFERENCED_TABLE_NAME,k.REFERENCED_COLUMN_NAME,r.DELETE_RULE,r.UPDATE_RULE FROM information_schema.KEY_COLUMN_USAGE k JOIN information_schema.REFERENTIAL_CONSTRAINTS r ON r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME AND r.TABLE_NAME=k.TABLE_NAME WHERE k.CONSTRAINT_SCHEMA=DATABASE() AND k.TABLE_NAME IN ('user_drafts','projects','project_versions') ORDER BY k.TABLE_NAME,k.CONSTRAINT_NAME,k.ORDINAL_POSITION");
    $constraints = $rows("SELECT TABLE_NAME,CONSTRAINT_NAME,CONSTRAINT_TYPE FROM information_schema.TABLE_CONSTRAINTS WHERE $scope ORDER BY TABLE_NAME,CONSTRAINT_NAME");
    $links = null;
    if (in_array('project_id', array_column(array_filter($columns, static fn ($c) => $c['TABLE_NAME'] === 'user_drafts'), 'COLUMN_NAME'), true)) {
        $links = $rows("SELECT id,project_id,revision FROM user_drafts ORDER BY id");
    }
    $migration = $rows("SELECT migration,batch FROM migrations WHERE migration='2026_12_17_000000_add_multiple_draft_links_and_revision'");
    return ['data' => $data, 'schema' => ['columns' => $columns, 'indexes' => $indexes, 'foreign' => $foreign, 'constraints' => $constraints],
        'links_hash' => $links === null ? null : hash('sha256', serialize($links)), 'migration_recorded' => count($migration)];
}
