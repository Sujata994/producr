#pragma once

#include "ProducrSourceTextShadowNode.h"

#include <react/renderer/componentregistry/ComponentDescriptorProviderRegistry.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>

namespace facebook::react {
using ProducrSourceTextComponentDescriptor =
    ConcreteComponentDescriptor<ProducrSourceTextShadowNode>;

void ProducrSourceTextSpec_registerComponentDescriptorsFromCodegen(
    std::shared_ptr<const ComponentDescriptorProviderRegistry> registry);
} // namespace facebook::react
