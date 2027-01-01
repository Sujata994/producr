#import "ProducrSourceTextRun.h"
#import <React/RCTFabricComponentsPlugins.h>
#import "ProducrSourceTextRunComponentDescriptor.h"
#import <react/renderer/components/ProducrSourceTextSpec/Props.h>
#import <react/renderer/components/ProducrSourceTextSpec/RCTComponentViewHelpers.h>

using namespace facebook::react;

@interface ProducrSourceTextRun () <RCTProducrSourceTextRunViewProtocol>

@end

@implementation ProducrSourceTextRun {
  NSString *_text;
}

+ (ComponentDescriptorProvider)componentDescriptorProvider {
  return concreteComponentDescriptorProvider<
      ProducrSourceTextRunComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame {
  if (self = [super initWithFrame:frame]) {
    static const auto defaultProps =
        std::make_shared<const ProducrSourceTextRunProps>();
    _props = defaultProps;
  }
  return self;
}

- (void)updateProps:(Props::Shared const &)props
           oldProps:(Props::Shared const &)oldProps {
  const auto &oldViewProps =
      *std::static_pointer_cast<ProducrSourceTextRunProps const>(_props);
  const auto &newViewProps =
      *std::static_pointer_cast<ProducrSourceTextRunProps const>(props);

  if (newViewProps.text != oldViewProps.text) {
    NSString *text = [NSString stringWithUTF8String:newViewProps.text.c_str()];
    _text = text;
  }

  [super updateProps:props oldProps:oldProps];
}

+ (BOOL)shouldBeRecycled {
  return NO;
}

Class<RCTComponentViewProtocol> ProducrSourceTextRunCls(void) {
  return ProducrSourceTextRun.class;
}

@end
