// Shapes of the API's answers (server/src). Keep them next to the server's: one interface per
// answer, named after what it is, documented when a field isn't obvious.

export interface SessionUser {
    sub: string;
    email: string;
    name: string;
    picture: string;
    admin: boolean;
}

export interface AllowEntry {
    entry: string;
    addedBy: string;
    added: number;
    note: string;
}

export interface AccountRow {
    sub: string;
    email: string;
    name: string;
    picture: string;
    lastLogin: number;
    admin: boolean;
    allowed: boolean;
}

/** The example resource (server/src/routes/items.ts) */
export interface Item {
    id: number;
    title: string;
    done: boolean;
    created: number;
}
