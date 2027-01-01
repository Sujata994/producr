#import <React/RCTUIManager.h>
#import <React/RCTViewManager.h>

@interface ProducrSourceTextManager : RCTViewManager
@end

@implementation ProducrSourceTextManager

RCT_EXPORT_MODULE(ProducrSourceText)

- (UIView *)view {
  return [[UIView alloc] init];
}

@end

@interface ProducrSourceTextRunManager : RCTViewManager
@end

@implementation ProducrSourceTextRunManager

RCT_EXPORT_MODULE(ProducrSourceTextRun)

- (UIView *)view {
  return nil;
}

@end
