#pragma once

#include <react/renderer/components/ProducrSourceTextSpec/EventEmitters.h>
#include <react/renderer/components/ProducrSourceTextSpec/Props.h>
#include <react/renderer/components/ProducrSourceTextSpec/States.h>
#include <react/renderer/components/view/ConcreteViewShadowNode.h>

namespace facebook::react {
extern const char ProducrSourceTextRunComponentName[];

using ProducrSourceTextRunShadowNode =
    ConcreteViewShadowNode<ProducrSourceTextRunComponentName, ProducrSourceTextRunProps,
                           ProducrSourceTextRunEventEmitter, ProducrSourceTextRunState>;
} // namespace facebook::react
