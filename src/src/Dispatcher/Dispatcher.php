<?php

/**
 * @package     RF Panorama 360
 * @copyright   (C) 2026 Ralf Fleischer
 * @license     GNU General Public License version 2 or later; see LICENSE
 */

namespace RalfFleischer\Module\Panorama360\Site\Dispatcher;

\defined('_JEXEC') or die;

use Joomla\CMS\Dispatcher\AbstractModuleDispatcher;
use Joomla\CMS\Helper\HelperFactoryAwareInterface;
use Joomla\CMS\Helper\HelperFactoryAwareTrait;

class Dispatcher extends AbstractModuleDispatcher implements HelperFactoryAwareInterface
{
    use HelperFactoryAwareTrait;

    protected function getLayoutData()
    {
        $data   = parent::getLayoutData();
        $config = $this->getHelperFactory()->getHelper('PanoramaHelper')->getConfig($data['params']);

        // Nothing selected yet: show no empty frame on the page.
        if ($config['scenes'] === []) {
            return false;
        }

        $data['config'] = $config;

        return $data;
    }
}
