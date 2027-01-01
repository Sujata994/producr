#pragma once

#include "ProducrSourceTextRunShadowNode.h"

#include <react/renderer/componentregistry/ComponentDescriptorProviderRegistry.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>

namespace facebook::react {
using ProducrSourceTextRunComponentDescriptor =
    ConcreteComponentDescriptor<ProducrSourceTextRunShadowNode>;

void ProducrSourceTextRunSpec_registerComponentDescriptorsFromCodegen(
    std::shared_ptr<const ComponentDescriptorProviderRegistry> registry);
} // namespace facebook::react
