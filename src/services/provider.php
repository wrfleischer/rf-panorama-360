<?php

/**
 * @package     RF Panorama 360
 * @copyright   (C) 2026 Ralf Fleischer
 * @license     GNU General Public License version 2 or later; see LICENSE
 */

\defined('_JEXEC') or die;

use Joomla\CMS\Extension\Service\Provider\HelperFactory;
use Joomla\CMS\Extension\Service\Provider\Module;
use Joomla\CMS\Extension\Service\Provider\ModuleDispatcherFactory;
use Joomla\DI\Container;
use Joomla\DI\ServiceProviderInterface;

return new class () implements ServiceProviderInterface {
    public function register(Container $container): void
    {
        $container->registerServiceProvider(new ModuleDispatcherFactory('\\RalfFleischer\\Module\\Panorama360'));
        $container->registerServiceProvider(new HelperFactory('\\RalfFleischer\\Module\\Panorama360\\Site\\Helper'));
        $container->registerServiceProvider(new Module());
    }
};
