declare module '*.module.css' { const styles: Readonly<Record<string, string>>; export default styles; }
declare module '*.css' {}
declare const process: { env: { NODE_ENV?: string } };
