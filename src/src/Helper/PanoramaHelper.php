<?php

/**
 * @package     RF Panorama 360
 * @copyright   (C) 2026 Ralf Fleischer
 * @license     GNU General Public License version 2 or later; see LICENSE
 */

namespace RalfFleischer\Module\Panorama360\Site\Helper;

\defined('_JEXEC') or die;

use Joomla\CMS\HTML\HTMLHelper;
use Joomla\CMS\Language\Text;
use Joomla\CMS\Router\Route;
use Joomla\CMS\Uri\Uri;
use Joomla\Registry\Registry;

/** Turns the saved module settings into the clean data the viewer script needs. */
class PanoramaHelper
{
    private const RATIOS = ['16/9', '2/1', '21/9', '4/3', '1/1'];

    public function getConfig(Registry $params): array
    {
        $scenes  = [];
        $numbers = [];
        $number  = 0;
        $start   = $params->get('start') === 'click' ? 'click' : 'visible';

        foreach ((array) $params->get('scenes', []) as $row) {
            $row = (object) $row;
            $number++;
            $video = ($row->kind ?? 'image') === 'video';
            $url   = self::mediaUrl((string) ($video ? $row->video ?? '' : $row->image ?? ''));

            if ($url === '') {
                continue;
            }

            // The number the editor sees may differ from the index when an entry has no file.
            $numbers[$number] = \count($scenes);
            $scenes[]         = [
                'title'    => trim((string) ($row->title ?? '')),
                'kind'     => $video ? 'video' : 'image',
                'url'      => $url,
                'preview'  => self::mediaUrl((string) ($row->preview ?? '')),
                // Each scene can differ from the general setting.
                'wait'     => (($row->start ?? '') ?: $start) === 'click',
                'autoplay' => $video && !empty($row->autoplay),
                'view'     => self::position((string) ($row->view ?? '')),
                'spots'    => (array) ($row->spots ?? []),
            ];
        }

        foreach ($scenes as &$scene) {
            $scene['spots'] = $this->getSpots($scene['spots'], $numbers);
        }

        unset($scene);

        $ratio = (string) $params->get('ratio', '16/9');

        return [
            'scenes'   => $scenes,
            'ratio'    => \in_array($ratio, self::RATIOS, true) ? $ratio : '16/9',
            'rotate'   => max(0.0, min(5.0, (float) $params->get('rotate', 0.5))),
            'controls' => (bool) $params->get('controls', 1),
            'scroll'   => (bool) $params->get('scroll', 1),
            'lang'     => $this->getTexts(),
        ];
    }

    private function getSpots(array $rows, array $numbers): array
    {
        $spots = [];

        foreach ($rows as $row) {
            $row      = (object) $row;
            $position = self::position((string) ($row->position ?? ''));

            if ($position === null) {
                continue;
            }

            $text = trim((string) ($row->text ?? ''));
            $spot = ['at' => $position, 'text' => $text, 'action' => 'text'];

            if (($row->action ?? '') === 'link') {
                $link = self::link((string) ($row->link ?? ''));

                if ($link !== '') {
                    $spot['action'] = 'link';
                    $spot['link']   = $link;
                    $spot['newtab'] = !empty($row->newtab);
                }
            } elseif (($row->action ?? '') === 'scene' && isset($numbers[(int) ($row->scene ?? 0)])) {
                $spot['action'] = 'scene';
                $spot['scene']  = $numbers[(int) $row->scene];
            }

            // A plain text spot without text would be a pin that does nothing.
            if ($spot['action'] !== 'text' || $text !== '') {
                $spots[] = $spot;
            }
        }

        return $spots;
    }

    /** "yaw; pitch" in degrees, as written by the position field. */
    private static function position(string $value): ?array
    {
        if (!preg_match('/^\s*(-?\d+(?:\.\d+)?)\s*;\s*(-?\d+(?:\.\d+)?)\s*$/', $value, $m)) {
            return null;
        }

        return ['yaw' => (float) $m[1], 'pitch' => max(-90.0, min(90.0, (float) $m[2]))];
    }

    /** Path from the media field => address that also works when Joomla runs in a subfolder. */
    private static function mediaUrl(string $value): string
    {
        $value = trim($value);

        if ($value === '') {
            return '';
        }

        $path = HTMLHelper::_('cleanImageURL', $value)->url;

        if (preg_match('#^https?://#i', $path)) {
            return $path;
        }

        $path = implode('/', array_map(fn ($part) => rawurlencode(rawurldecode($part)), explode('/', ltrim($path, '/'))));

        return Uri::root(true) . '/' . $path;
    }

    /** Only web, mail and phone links or addresses of this site; never "javascript:". */
    private static function link(string $value): string
    {
        $value = trim($value);

        if ($value === '' || preg_match('#^(https?://|mailto:|tel:|/(?!/)|\#)#i', $value)) {
            return $value;
        }

        if (str_starts_with($value, 'index.php')) {
            return Route::_($value, false);
        }

        return preg_match('#^[a-z][a-z0-9+.-]*:|^//|^\\\\#i', $value) ? '' : Uri::root(true) . '/' . $value;
    }

    private function getTexts(): array
    {
        $texts = [];

        foreach ([
            'zoom', 'zoomOut', 'zoomIn', 'moveUp', 'moveDown', 'moveLeft', 'moveRight', 'description', 'fullscreen', 'loading', 'menu', 'close',
            'twoFingers', 'ctrlZoom', 'loadError', 'webglError', 'autorotate', 'gyroscope', 'videoPlay', 'videoVolume', 'soundOn', 'openImage', 'openVideo',
        ] as $key) {
            $texts[$key] = Text::_('MOD_RF_PANORAMA360_JS_' . strtoupper($key));
        }

        return $texts;
    }
}
