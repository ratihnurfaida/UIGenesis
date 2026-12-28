<?php

namespace App\Support;

use Dom\HTMLDocument;
use InvalidArgumentException;

final class AiElementPatch
{
    public const PROPERTIES = ['color', 'background-color', 'font-family', 'font-size', 'font-weight',
        'line-height', 'letter-spacing', 'width', 'height', 'border-color', 'border-width', 'border-style', 'border-radius'];
    private const TEXT_TAGS = ['h1','h2','h3','h4','h5','h6','p','span','strong','b','em','small','a','button','li','label','div'];
    private const TAGS = [...self::TEXT_TAGS, 'img','section','article','header','nav','footer','aside','ul','ol','figure','figcaption'];

    public static function value(string $property, mixed $value): ?string
    {
        if (!is_string($value) || strlen($value) > 64 || !in_array($property, self::PROPERTIES, true)) return null;
        $value = trim($value);
        if (in_array($property, ['color','background-color','border-color'], true))
            return preg_match('/^#[0-9a-f]{6}$/iD', $value) ? strtolower($value) : null;
        if ($property === 'font-family')
            return in_array($value, ['Inter','Arial','Georgia','Verdana','Times New Roman','monospace','sans-serif'], true) ? $value : null;
        if ($property === 'font-weight') return in_array($value, ['400','500','600','700','800'], true) ? $value : null;
        if ($property === 'border-style') return in_array($value, ['none','solid','dashed','dotted'], true) ? $value : null;
        if ($property === 'line-height' && preg_match('/^(?:1(?:\.\d{1,2})?|2(?:\.\d{1,2})?|3(?:\.0{1,2})?)$/D', $value)) return $value;
        if (!preg_match('/^(\d{1,4}(?:\.\d{1,2})?)(px|%)$/D', $value, $m)) return null;
        $n = (float) $m[1]; $unit = $m[2];
        $ok = match ($property) {
            'font-size' => $unit === 'px' && $n >= 8 && $n <= 160,
            'letter-spacing' => $unit === 'px' && $n <= 12,
            'width','height' => $n >= 1 && $n <= ($unit === '%' ? 100 : 2000),
            'border-width' => $unit === 'px' && $n <= 12,
            'border-radius' => $unit === 'px' && $n <= 200,
            default => false,
        };
        return $ok ? $value : null;
    }

    public static function target(string $html, array $path, string $tag, string $id, string $namespace, ?int $singleIndex): array
    {
        if (strlen($html) > 250000 || count($path) < 1 || count($path) > 24) throw new InvalidArgumentException('Target tidak valid.');
        $doc = HTMLDocument::createFromString('<!doctype html><html><body>'.$html.'</body></html>', LIBXML_NOERROR);
        $body = $doc->getElementsByTagName('body')->item(0);
        $node = $body; $segments = [];
        foreach ($path as $position) {
            if (!is_int($position) || $position < 0 || $position > 10000) throw new InvalidArgumentException('Target tidak valid.');
            $children = [];
            foreach ($node->childNodes as $child) if ($child->nodeType === XML_ELEMENT_NODE) $children[] = $child;
            $node = $children[$position] ?? null;
            if (!$node) throw new InvalidArgumentException('Target tidak ditemukan.');
            if ($node->namespaceURI !== 'http://www.w3.org/1999/xhtml'
                || in_array(strtolower($node->tagName), ['script','style','iframe','object','embed','template'], true))
                throw new InvalidArgumentException('Target berada di area terlarang.');
            $segments[] = strtolower($node->tagName).'-'.$position;
        }
        $actualTag = strtolower($node->tagName);
        if ($actualTag !== $tag || !in_array($actualTag, self::TAGS, true)) throw new InvalidArgumentException('Jenis target tidak didukung.');
        $hasChildren = false;
        foreach ($node->childNodes as $child) if ($child->nodeType === XML_ELEMENT_NODE) $hasChildren = true;
        $existing = $node->getAttribute('data-uig-editor-id');
        $prefix = $singleIndex === null ? '' : 'main-1_section-'.$singleIndex.'_';
        $expected = 'uig_'.rawurlencode($namespace).'_'.$prefix.implode('_', $segments);
        // Match encodeURIComponent for the namespace used by the browser.
        $expected = str_ireplace(['%21','%27','%28','%29','%2A'], ['!',"'",'(',')','*'], $expected);
        if ($id !== ($existing ?: $expected)) throw new InvalidArgumentException('Identitas target tidak cocok.');
        if ($existing) {
            $count = 0;
            foreach ($doc->getElementsByTagName('*') as $element) if ($element->getAttribute('data-uig-editor-id') === $existing) $count++;
            if ($count !== 1) throw new InvalidArgumentException('Identitas target duplikat.');
        }
        return ['tag' => $actualTag, 'text' => $hasChildren ? '' : mb_substr(trim(preg_replace('/\s+/u', ' ', $node->textContent) ?? ''), 0, 500),
            'textEditable' => !$hasChildren && in_array($actualTag, self::TEXT_TAGS, true)];
    }

    public static function validate(array $proposal, bool $textEditable): array
    {
        if (array_diff(array_keys($proposal), ['text','styles']) || !array_key_exists('text', $proposal)
            || !is_array($proposal['styles'] ?? null) || !array_is_list($proposal['styles']) || count($proposal['styles']) > 8)
            throw new InvalidArgumentException('Respons perubahan tidak valid.');
        $text = $proposal['text'];
        if ($text !== null && (!$textEditable || !is_string($text) || mb_strlen($text) > 1000 || preg_match('/[<>\x00-\x08\x0B\x0C\x0E-\x1F]/u', $text)))
            throw new InvalidArgumentException('Perubahan teks tidak valid.');
        $styles = []; $seen = [];
        foreach ($proposal['styles'] as $style) {
            if (!is_array($style) || array_diff(array_keys($style), ['property','value']) || !is_string($style['property'] ?? null))
                throw new InvalidArgumentException('Gaya tidak valid.');
            $property = $style['property']; $value = self::value($property, $style['value'] ?? null);
            if ($value === null || isset($seen[$property])) throw new InvalidArgumentException('Gaya tidak diizinkan.');
            $seen[$property] = true; $styles[] = ['property' => $property, 'value' => $value];
        }
        if ($text === null && !$styles) throw new InvalidArgumentException('Tidak ada perubahan yang valid.');
        return ['text' => $text, 'styles' => $styles];
    }

    public static function contextStyles(array $styles): array
    {
        if (count($styles) > count(self::PROPERTIES)) throw new InvalidArgumentException('Konteks gaya terlalu besar.');
        $result = [];
        foreach ($styles as $property => $raw) {
            if (!is_string($property) || ($value = self::value($property, $raw)) === null)
                throw new InvalidArgumentException('Konteks gaya tidak valid.');
            $result[$property] = $value;
        }
        return $result;
    }
}
