#pragma once

#include "HybridProducrHighlightsSpec.hpp"

namespace margelo::nitro::producrhighlights {

class HybridProducrHighlights : public HybridProducrHighlightsSpec {
public:
  HybridProducrHighlights() : HybridObject(TAG) {}

  std::optional<std::shared_ptr<ArrayBuffer>> tokenize(SourceText source,
                                                       double language) override;
};

} // namespace margelo::nitro::producrhighlights
