<?php

/**
 * @package     RF Panorama 360
 * @copyright   (C) 2026 Ralf Fleischer
 * @license     GNU General Public License version 2 or later; see LICENSE
 */

namespace RalfFleischer\Module\Panorama360\Site\Field;

\defined('_JEXEC') or die;

use Joomla\CMS\Factory;
use Joomla\CMS\Form\FormField;
use Joomla\CMS\Language\Text;

/** Text field "yaw; pitch" with a button that lets the editor click the spot in the panorama. */
class PositionField extends FormField
{
    protected $type = 'Position';

    protected function getInput()
    {
        $document = Factory::getApplication()->getDocument();
        $wa       = $document->getWebAssetManager();
        $wa->getRegistry()->addExtensionRegistryFile('mod_rf_panorama360');
        $wa->useStyle('mod_rf_panorama360.viewer')->useStyle('mod_rf_panorama360.admin')->useScript('mod_rf_panorama360.admin');

        foreach (['PICK_TITLE', 'PICK_HINT', 'PICK_APPLY', 'PICK_CANCEL', 'PICK_NOFILE', 'JS_LOADERROR', 'PREVIEW_BUSY', 'PREVIEW_FAILED'] as $key) {
            Text::script('MOD_RF_PANORAMA360_' . $key);
        }

        $escape = fn ($text) => htmlspecialchars((string) $text, ENT_QUOTES, 'UTF-8');

        return '<div class="input-group rf-position">'
            . '<input type="text" class="form-control" name="' . $escape($this->name) . '" id="' . $escape($this->id) . '" value="' . $escape($this->value)
            . '" placeholder="0; 0" pattern="\s*-?\d+(\.\d+)?\s*;\s*-?\d+(\.\d+)?\s*" autocomplete="off">'
            . '<button type="button" class="btn btn-primary" data-rf-pick><span class="icon-location" aria-hidden="true"></span> '
            . $escape(Text::_('MOD_RF_PANORAMA360_PICK')) . '</button></div>';
    }
}
