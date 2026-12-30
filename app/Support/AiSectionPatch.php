<?php
// Memvalidasi perubahan di dalam section terpilih.

namespace App\Support;

use Dom\HTMLDocument;
use InvalidArgumentException;

final class AiSectionPatch
{
    private const TAGS = ['section', 'article', 'header', 'nav', 'footer', 'aside', 'div', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'strong', 'b', 'em', 'small', 'a', 'button', 'label', 'figure', 'figcaption', 'img'];
    private const TEXT_TAGS = ['li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'strong', 'b', 'em', 'small', 'a', 'button', 'label', 'figcaption', 'div'];
    private const LAYOUT = ['display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'gap', 'padding', 'order', 'grid-template-columns'];
    public const MAX_OPERATIONS = 16;

    public static function properties(): array
    {
        return array_merge(AiElementPatch::PROPERTIES, self::LAYOUT);
    }

    private static function kind($node): ?string
    {
        $tag = strtolower($node->tagName);
        if ($tag === 'nav' || $node->getAttribute('role') === 'navigation') return 'navbar';
        if ($tag === 'footer' || $node->getAttribute('role') === 'contentinfo') return 'footer';
        if (!in_array($tag, ['section', 'article', 'header', 'div', 'ul', 'ol'], true)) return null;
        $classes = preg_split('/\s+/', trim((string) $node->getAttribute('class'))) ?: [];
        if ($node->hasAttribute('data-product-card') || array_intersect($classes, ['product-card', 'product-item', 'ug-product-card'])) {
            return 'product-card';
        }
        $label = implode(' ', [$node->getAttribute('data-section'), $node->getAttribute('id'), $node->getAttribute('class')]);
        if (preg_match('/(?:^|\s)(?:(?:section|ug|mk)[-_])?(hero|navbar|navigation|nav|product[-_]?grid|products|catalog|katalog|testimonials?|ulasan|footer|pricing|features|fitur)(?:[-_]section)?(?=$|\s)/i', $label, $m))
            return strtolower(str_replace('_', '-', $m[1]));
        return in_array($tag, ['section', 'article', 'header'], true) || $node->hasAttribute('data-section') ? $tag : null;
    }

    // Memastikan identitas dan batas elemen terpilih.
    public static function target(string $html, array $path, string $tag, string $id, string $namespace, ?int $singleIndex): array
    {
        if (strlen($html) > 250000 || count($path) < 1 || count($path) > 24 || strlen($id) > 512)
            throw new InvalidArgumentException('Target section tidak valid.');
        // Telusuri jalur section sebelum memvalidasi perubahan.
        $doc = HTMLDocument::createFromString('<!doctype html><html><body>'.$html.'</body></html>', LIBXML_NOERROR);
        $node = $doc->getElementsByTagName('body')->item(0);
        $segments = [];
        foreach ($path as $position) {
            if (!is_int($position) || $position < 0 || $position > 10000) throw new InvalidArgumentException('Jalur target tidak valid.');
            $children = [];
            foreach ($node->childNodes as $child) if ($child->nodeType === XML_ELEMENT_NODE) $children[] = $child;
            $node = $children[$position] ?? null;
            if (!$node) throw new InvalidArgumentException('Section tidak ditemukan.');
            if ($node->namespaceURI !== 'http://www.w3.org/1999/xhtml'
                || in_array(strtolower($node->tagName), ['script', 'style', 'iframe', 'object', 'embed', 'template'], true))
                throw new InvalidArgumentException('Target section berada di area terlarang.');
            $segments[] = strtolower($node->tagName).'-'.$position;
        }
        $kind = self::kind($node);
        if (!$kind || strtolower($node->tagName) !== $tag) throw new InvalidArgumentException('Jenis section tidak didukung.');
        $counts = [];
        foreach ($doc->getElementsByTagName('*') as $el) {
            $existing = (string) $el->getAttribute('data-uig-editor-id');
            if ($existing !== '') $counts[$existing] = ($counts[$existing] ?? 0) + 1;
        }
        $prefix = 'uig_'.str_ireplace(['%21', '%27', '%28', '%29', '%2A'], ['!', "'", '(', ')', '*'], rawurlencode($namespace)).'_'
            .($singleIndex === null ? '' : 'main-1_section-'.$singleIndex.'_');
        $targets = [];
        $context = [];
        $visited = 0;
        $complete = true;
        $walk = function ($el, array $parts, int $depth, ?string $parent) use (&$walk, &$targets, &$context, &$visited, &$complete, $counts, $prefix) {
            if (++$visited > 500 || count($context) >= 40 || $depth > 6) { $complete = false;
            return; }
            $name = strtolower($el->tagName);
            if (!in_array($name, self::TAGS, true)) { $complete = false;
            return; }
            $existing = (string) $el->getAttribute('data-uig-editor-id');
            $key = $existing !== '' ? $existing : $prefix.implode('_', $parts);
            if ($existing === '') {
                $base = $key;
                $suffix = 0;
                while (isset($counts[$key]) || isset($targets[$key])) $key = $base.'_'.(++$suffix);
            }
            if (strlen($key) > 512 || ($existing !== '' && ($counts[$existing] ?? 0) !== 1) || isset($targets[$key]))
                throw new InvalidArgumentException('Identitas target duplikat atau tidak valid.');
            $children = [];
            foreach ($el->childNodes as $child) if ($child->nodeType === XML_ELEMENT_NODE) $children[] = $child;
            $editable = !$children && in_array($name, self::TEXT_TAGS, true);
            $targets[$key] = ['tag' => $name, 'textEditable' => $editable, 'parent' => $parent];
            $entry = ['id' => $key, 'tag' => $name, 'parent' => $parent];
            if ($editable) $entry['text'] = mb_substr(trim(preg_replace('/\s+/u', ' ', $el->textContent) ?? ''), 0, 180);
            $classes = preg_split('/\s+/', trim((string) $el->getAttribute('class'))) ?: [];
            $classes = array_slice(array_values(array_filter($classes, fn ($c) => preg_match('/^[a-z0-9_-]{1,48}$/iD', $c))), 0, 5);
            if ($classes) $entry['classes'] = $classes;
            $styles = [];
            foreach (explode(';', (string) $el->getAttribute('style')) as $declaration) {
                $pair = explode(':', $declaration, 2);
                if (count($pair) !== 2) continue;
                $property = strtolower(trim($pair[0]));
                $value = self::styleValue($property, trim($pair[1]));
                if ($value !== null) $styles[$property] = $value;
            }
            if ($styles) $entry['styles'] = $styles;
            $context[] = $entry;
            foreach ($children as $i => $child) $walk($child, [...$parts, strtolower($child->tagName).'-'.$i], $depth + 1, $key);
        };
        $walk($node, $segments, 0, null);
        if (!$context || $context[0]['id'] !== $id) throw new InvalidArgumentException('Identitas section tidak cocok.');
        if (strlen(json_encode($context, JSON_THROW_ON_ERROR)) > 16000) throw new InvalidArgumentException('Konteks section terlalu besar.');
        return ['kind' => $kind, 'nodes' => $context, 'targets' => $targets, 'complete' => $complete];
    }

    // Memvalidasi nilai gaya desain.
    public static function styleValue(string $property, mixed $value): ?string
    {
        if ($property === 'width' && (!is_string($value) || !str_ends_with(trim($value), '%'))) return null;
        if (in_array($property, AiElementPatch::PROPERTIES, true)) return AiElementPatch::value($property, $value);
        if (!is_string($value) || strlen($value) > 64 || !in_array($property, self::LAYOUT, true)) return null;
        $allowed = match ($property) {
            'display' => ['block', 'flex', 'grid'],
            'flex-direction' => ['row', 'column', 'row-reverse', 'column-reverse'],
            'flex-wrap' => ['wrap'],
            'align-items' => ['start', 'center', 'end', 'stretch'],
            'justify-content' => ['start', 'center', 'end', 'space-between', 'space-around'],
            'grid-template-columns' => ['repeat(auto-fit, minmax(min(100%, 220px), 1fr))', 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))'],
            default => [],
        };
        if (in_array($value, $allowed, true)) return $value;
        if ($property === 'order' && preg_match('/^-?[0-9]$|^10$/D', $value)) return $value;
        if (in_array($property, ['gap', 'padding'], true) && preg_match('/^([0-9]{1,2})px$/D', $value, $m) && (int) $m[1] <= 64) return $value;
        return null;
    }

    public static function validate(array $proposal, array $target): array
    {
        $ops = $proposal['operations'] ?? null;
        if (array_diff(array_keys($proposal), ['operations']) || !is_array($ops) || !array_is_list($ops)
            || count($ops) < 1 || count($ops) > self::MAX_OPERATIONS) throw new InvalidArgumentException('Operasi section tidak valid.');
        $result = [];
        $seen = [];
        $targets = $target['targets'];
        foreach ($ops as $op) {
            if (!is_array($op) || array_diff(array_keys($op), ['type', 'target', 'property', 'value'])
                || !is_string($op['target'] ?? null) || !isset($targets[$op['target']])
                || !is_string($op['property'] ?? null) || !is_string($op['value'] ?? null))
                throw new InvalidArgumentException('Target operasi di luar section.');
            $type = $op['type'] ?? '';
            $property = $op['property'];
            $value = $op['value'];
            $id = $op['target'];
            if ($type === 'text') {
                if ($property !== '' || !$targets[$id]['textEditable'] || mb_strlen($value) > 1000
                    || preg_match('/[<>\x00-\x08\x0B\x0C\x0E-\x1F]/u', $value))
                    throw new InvalidArgumentException('Teks tidak diizinkan.');
            } elseif ($type === 'style') {
                if ($property === 'order' && $targets[$id]['parent'] === null)
                    throw new InvalidArgumentException('Urutan section di luar batas target.');
                $value = self::styleValue($property, $value);
                if ($value === null) throw new InvalidArgumentException('Gaya section tidak diizinkan.');
            } elseif ($type === 'move') {
                if (!$target['complete'] || $property !== '' || $targets[$id]['parent'] === null || !isset($targets[$value])
                    || $id === $value || $targets[$value]['parent'] !== $targets[$id]['parent'])
                    throw new InvalidArgumentException('Pemindahan harus dalam induk section yang sama.');
            } else throw new InvalidArgumentException('Jenis operasi tidak didukung.');
            $key = $id.'|'.$type.'|'.$property;
            if (isset($seen[$key])) throw new InvalidArgumentException('Operasi duplikat.');
            $seen[$key] = true;
            $result[] = ['type' => $type, 'target' => $id, 'property' => $property, 'value' => $value];
        }
        foreach ($result as $op) {
            if ($op['type'] === 'style' && (($op['property'] === 'display' && $op['value'] === 'flex')
                || ($op['property'] === 'flex-direction' && in_array($op['value'], ['row', 'row-reverse'], true)))
                && !isset($seen[$op['target'].'|style|flex-wrap']))
                throw new InvalidArgumentException('Layout flex horizontal memerlukan flex-wrap.');
        }
        return ['operations' => $result];
    }
}
