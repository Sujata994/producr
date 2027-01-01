#pragma once

#include <ProducrHighlights/HybridProducrHighlightsSpec.hpp>

namespace margelo::nitro::app::producrhighlights {

class HybridProducrHighlights : public HybridProducrHighlightsSpec {
public:
  HybridProducrHighlights() = default;

  std::optional<ArrayBuffer> tokenize(const std::string& source, double language) override;
};

} // namespace margelo::nitro::app::producrhighlights
