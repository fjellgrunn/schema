type Rule = Record<string, unknown>;
export declare function generate(raw: unknown): {
    graph: Record<string, {
        owner: string | null;
        refs: Record<string, string>;
    }>;
    cache: Record<string, {
        key: {
            kt: string;
            id: "string" | "integer";
        }[];
        views: string[];
        partitionBy: string[];
    }>;
    playbook: string;
    typescript: string;
    python: string;
    rust: string;
    postgres: string;
    mapping: Rule;
    jsonSchema: {
        $schema: string;
        $defs: Rule;
        oneOf: {
            $ref: string;
        }[];
    };
    openapi: {
        openapi: string;
        info: {
            title: string;
            version: string;
        };
        paths: Rule;
        components: {
            schemas: Rule;
        };
    };
    graphql: string;
};
export {};
