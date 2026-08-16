// "declaration file" — tells TypeScript about a type it doesn't know, without needing real implementation
//  to get rid of the No module found error on svg import
declare module '*.svg' {
  const content: string;
  export default content;
}