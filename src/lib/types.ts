export type Id<T extends string = string> = string & { readonly __table?: T }
