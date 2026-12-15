const { withAppDelegate } = require('@expo/config-plugins');

function patchAppDelegate(source) {
  const handler = 'if GIDSignIn.sharedInstance.handle(url) { return true }';
  if (source.includes(handler)) return source;
  if (!source.includes('import GoogleSignIn')) source = 'import GoogleSignIn\n' + source;
  const existing = /(?:public\s+)?override\s+func\s+application\(\s*_\s+\w+:\s*UIApplication,\s*open\s+url:\s*URL,\s*options:\s*\[UIApplication\.OpenURLOptionsKey:\s*Any\]\s*(?:=\s*\[:\])?\s*\)\s*->\s*Bool\s*\{/m;
  if (existing.test(source)) return source.replace(existing, match => match + '\n    ' + handler);
  if (/open\s+url:\s*URL/.test(source)) throw new Error('Review the custom iOS URL handler before adding Google sign-in.');
  const appClass = /class\s+AppDelegate[^\{]*\{/;
  if (!appClass.test(source)) throw new Error('Google sign-in requires the Expo Swift AppDelegate.');
  return source.replace(appClass, match => match + `
  public override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    ${handler}
    return super.application(app, open: url, options: options)
  }
`);
}

function withGoogleSignInIos(config) {
  return withAppDelegate(config, next => {
    if (next.modResults.language !== 'swift') throw new Error('Google sign-in requires a Swift AppDelegate.');
    next.modResults.contents = patchAppDelegate(next.modResults.contents);
    return next;
  });
}
module.exports = withGoogleSignInIos;
module.exports.patchAppDelegate = patchAppDelegate;
