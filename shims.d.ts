declare module '*.vue' {
  import Vue from 'vue'
  export default Vue
}

declare module '*.svg' {
  const content: string;
  export default content;
}

declare module '*.png' {
  const content: string;
  export default content;
}

declare module 'vue-router' {
  import VueRouter, { RouteConfig } from 'node_modules/vue-router'
  export * from 'node_modules/vue-router'
  export default class extends VueRouter {
    public addRoutes (routes: RouteConfig[], useRouteQueue?: boolean, priority?: number): void;
  }
}

// FilePond publishes these subpaths through "exports", which "moduleResolution: node" does not read.
declare module 'filepond/extensions' {
  export * from 'node_modules/filepond/types/extensions'
}

declare module 'filepond/templates' {
  export * from 'node_modules/filepond/types/templates'
}

declare module 'filepond/locales/en-gb.js' {
  export * from 'node_modules/filepond/types/locales/en-gb'
}
