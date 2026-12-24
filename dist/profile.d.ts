/** Fjell portability profile 1. JSON inputs must be parsed and size-bounded by the caller. */
export type Id = string | number;
export interface Key {
    kt: string;
    pk: Id;
    loc?: {
        kt: string;
        lk: Id;
    }[];
}
export type Scalar = string | number | boolean | null;
export type Field = {
    type: "string" | "boolean" | "integer";
    nullable?: boolean;
    min?: number;
    max?: number;
};
export interface Kind {
    id: "integer" | "string";
    parents: string[];
    fields: Record<string, Field>;
    refs: Record<string, string>;
    views: Record<string, string[]>;
}
export interface Domain {
    format: "fjell.domain/1";
    name: string;
    version: number;
    items: Record<string, Kind>;
}
type At = {
    at: string;
};
export interface Snapshot {
    key: Key;
    events: {
        created: At;
        updated: At;
        deleted: {
            at: string | null;
        };
    };
    refs?: Record<string, {
        key: Key;
    }>;
    [name: string]: unknown;
}
export interface Projection {
    format: "fjell.view/1";
    key: Key;
    view: string;
    fields: Record<string, Scalar>;
}
export declare class Invalid extends Error {
    readonly code: "DOMAIN" | "KEY" | "ITEM" | "DUPLICATE" | "MISSING" | "VIEW" | "PATCH";
    readonly path: string;
    constructor(code: "DOMAIN" | "KEY" | "ITEM" | "DUPLICATE" | "MISSING" | "VIEW" | "PATCH", path: string);
}
export declare function domain(raw: unknown): Domain;
/** Canonical token. Validate the route type with key() before indexing a domain. */
export declare function identity(v: unknown): string;
export declare function parent(key: Key): Key | null;
export declare function key(d: Domain, v: unknown): Key;
export declare function item(d: Domain, v: unknown): Snapshot;
/** Closed-world checks are explicit. Use item() for individually authorized rows. */
export declare function snapshot(d: Domain, raw: unknown): Snapshot[];
export declare function project(d: Domain, raw: unknown, view: string): Projection;
/** Caller supplies already-authorized field names. Does not grant access or save a record. */
export declare function patch(d: Domain, raw: unknown, changes: unknown, writable: readonly string[]): Snapshot;
export {};
