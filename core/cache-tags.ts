// The server renderer evaluates this bundled module separately for every render.
// Reusing the server bundle across renders would make this binding shared.
let cacheTags: Set<string> | undefined

export function bindCacheTags (tags: Set<string>): void {
  cacheTags = tags
}

export function addCacheTag (tag: string): void {
  cacheTags?.add(tag)
}
