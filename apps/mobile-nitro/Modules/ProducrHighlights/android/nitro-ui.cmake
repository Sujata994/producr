set(T3H_LEXER "${CMAKE_CURRENT_LIST_DIR}/../lexer")

add_library(ProducrHighlightsLexer STATIC
  "${T3H_LEXER}/producr_highlights.c"
  "${T3H_LEXER}/Vendor/highlights/highlights.c"
  "${T3H_LEXER}/Vendor/wasm2c/wasm-rt-impl.c"
  "${T3H_LEXER}/Vendor/wasm2c/wasm-rt-mem-impl.c"
)

set_target_properties(ProducrHighlightsLexer PROPERTIES
  C_STANDARD 99
  C_EXTENSIONS ON
)

target_include_directories(ProducrHighlightsLexer
  PUBLIC "${T3H_LEXER}/include"
  PRIVATE
    "${T3H_LEXER}"
    "${T3H_LEXER}/Vendor"
    "${T3H_LEXER}/Vendor/highlights"
    "${T3H_LEXER}/Vendor/wasm2c"
)

# Plain malloc memory with explicit bounds checks: no guard-page signal handlers competing with ART.
target_compile_definitions(ProducrHighlightsLexer PRIVATE
  WASM_RT_USE_MMAP=0
  WASM_RT_MEMCHECK_BOUNDS_CHECK=1
  WASM_RT_SKIP_SIGNAL_RECOVERY=1
)

# Generated lexers are several times slower unoptimized, so Debug builds use -O2 too.
target_compile_options(ProducrHighlightsLexer PRIVATE -O2)

target_link_libraries(ProducrHighlights ProducrHighlightsLexer)
