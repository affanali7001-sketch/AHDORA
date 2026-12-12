/**
 * Image asset module declarations. Expo SDK 58's bundled types do
 * not declare `*.png` requires, so they are declared here — this is
 * what lets `require('../../assets/images/welcome-mosque.png')`
 * typecheck (Metro resolves the file at bundle time).
 */
declare module '*.png' {
  const src: number;
  export default src;
}

declare module '*.jpg' {
  const src: number;
  export default src;
}

declare module '*.jpeg' {
  const src: number;
  export default src;
}

declare module '*.webp' {
  const src: number;
  export default src;
}
