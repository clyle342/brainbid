import Database from "better-sqlite3";
import { SCHEMA_SQL } from "./schema";

export type Db = Database.Database;

//opens or makes a temporary DB (in memory)
export function openDatabase (filename: string = ':memory:') : Db{
    const db =new Database (filename);
    db.pragma ('foreign_keys =ON');
    db.exec (SCHEMA_SQL);
    return db;
}