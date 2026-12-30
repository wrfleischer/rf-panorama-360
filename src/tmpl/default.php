<?php

/**
 * @package     RF Panorama 360
 * @copyright   (C) 2026 Ralf Fleischer
 * @license     GNU General Public License version 2 or later; see LICENSE
 */

\defined('_JEXEC') or die;

use Joomla\CMS\Language\Text;

/**
 * @var array                                          $config  Data from PanoramaHelper
 * @var stdClass                                       $module
 * @var Joomla\CMS\Application\CMSApplicationInterface $app
 */

$wa = $app->getDocument()->getWebAssetManager();
$wa->getRegistry()->addExtensionRegistryFile('mod_rf_panorama360');
$wa->useStyle('mod_rf_panorama360.viewer')->useStyle('mod_rf_panorama360.site')->useScript('mod_rf_panorama360.site');

$first   = $config['scenes'][0];
$escape  = fn ($text) => htmlspecialchars((string) $text, ENT_QUOTES, 'UTF-8');
$preview = $first['preview'] !== '' ? ' style="background-image:url(\'' . $escape(str_replace(["'", '(', ')'], ['%27', '%28', '%29'], $first['preview'])) . '\')"' : '';
$json    = json_encode($config, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
?>
<div class="rf-pano" id="rf-pano-<?php echo (int) $module->id; ?>" data-rf-pano style="--rf-pano-ratio:<?php echo $config['ratio']; ?>">
    <div class="rf-pano__stage">
        <div class="rf-pano__view"></div>
        <button type="button" class="rf-pano__start"<?php echo $preview; ?> hidden>
            <span class="rf-pano__title"<?php echo $first['title'] === '' ? ' hidden' : ''; ?>><?php echo $escape($first['title']); ?></span>
            <span class="rf-pano__badge"><?php echo $escape($config['lang'][$first['kind'] === 'video' ? 'openVideo' : 'openImage']); ?></span>
        </button>
        <noscript><p class="rf-pano__note"><?php echo $escape(Text::_('MOD_RF_PANORAMA360_NOSCRIPT')); ?></p></noscript>
    </div>
    <?php if (count($config['scenes']) > 1) : ?>
        <div class="rf-pano__scenes" role="group" aria-label="<?php echo $escape(Text::_('MOD_RF_PANORAMA360_SCENES')); ?>">
            <?php foreach ($config['scenes'] as $i => $scene) : ?>
                <button type="button" data-rf-scene="<?php echo $i; ?>" aria-pressed="<?php echo $i === 0 ? 'true' : 'false'; ?>"><?php
                    echo $escape($scene['title'] !== '' ? $scene['title'] : Text::sprintf('MOD_RF_PANORAMA360_SCENE_N', $i + 1));
                ?></button>
            <?php endforeach; ?>
        </div>
    <?php endif; ?>
    <script type="application/json" data-rf-config><?php echo $json; ?></script>
</div>
