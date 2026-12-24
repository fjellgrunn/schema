#!/usr/bin/env bash
# Disposable compiler project and isolated PostgreSQL catalog. No host ports.
set -euo pipefail
root=$(mktemp -d)
db=$(docker run --detach --rm --tmpfs /var/lib/postgresql/data -e POSTGRES_PASSWORD=example postgres:17-alpine)
cleanup(){ docker stop "$db" >/dev/null; rm -rf -- "$root"; }
trap cleanup EXIT
for attempt in {1..60};do
 if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres >/dev/null;then break;fi
 sleep 1
done
mkdir "$root/src"
cat > "$root/Cargo.toml" <<'TOML'
[package]
name = "bindings"
version = "0.0.0"
edition = "2024"
[dependencies]
serde = {version="1",features=["derive"]}
serde_json = "1"
TOML
for domain in cup ledger;do
  node examples/generate.mjs fixtures/"$domain".json "$root/$domain"
  (cd "$root/$domain"; python3 python.py)
  node_modules/.bin/tsc --strict --noEmit --target ES2022 --module NodeNext "$root/$domain/typescript.ts"
  cp "$root/$domain/rust.rs" "$root/src/$domain.rs"
  echo "pub mod $domain;" >> "$root/src/lib.rs"
  docker exec -i "$db" psql -v ON_ERROR_STOP=1 -U postgres < "$root/$domain/postgres.sql"
done
cp fixtures/cup-items.json fixtures/ledger-items.json "$root/src/"
cat >> "$root/src/lib.rs" <<'RS'
#[test]
fn round_trip() {
    let rows: serde_json::Value = serde_json::from_str(include_str!("ledger-items.json")).unwrap();
    let e: ledger::Item_entry = serde_json::from_value(rows[2].clone()).unwrap();
    assert_eq!(serde_json::to_value(e).unwrap(), rows[2]);
    let mut missing = rows[2].clone();
    missing["events"]["deleted"] = serde_json::json!({});
    assert!(serde_json::from_value::<ledger::Item_entry>(missing).is_err());
}
#[test]
fn nullable_is_still_required() {
    let rows: serde_json::Value = serde_json::from_str(include_str!("cup-items.json")).unwrap();
    let mut registration = rows[3].clone();
    let parsed: cup::Item_registration = serde_json::from_value(registration.clone()).unwrap();
    assert_eq!(serde_json::to_value(parsed).unwrap(), registration);
    registration.as_object_mut().unwrap().remove("end");
    assert!(serde_json::from_value::<cup::Item_registration>(registration).is_err());
}
RS
cargo test --manifest-path "$root/Cargo.toml"
docker exec -i "$db" psql -v ON_ERROR_STOP=1 -U postgres <<'SQL'
BEGIN;
INSERT INTO fj_account (pk, f_label, events) VALUES ('x', 'Travel', '{}');
INSERT INTO fj_statement (pk, owner0, f_status, events) VALUES ('month','x','open','{}');
INSERT INTO fj_merchant (pk, f_name, events) VALUES ('m','Books','{}');
INSERT INTO fj_entry (pk,owner0,owner1,"f_amountMinor",f_currency,f_category,r0_pk,events)
VALUES(0,'month','x',-1250,'USD','books','m','{}');
SET CONSTRAINTS ALL IMMEDIATE;
DO $$
BEGIN
  BEGIN
    INSERT INTO fj_entry SELECT * FROM fj_entry;
    RAISE EXCEPTION 'expected duplicate violation';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE fj_entry SET owner1 = 'other';
    RAISE EXCEPTION 'expected parent violation';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END $$;
ROLLBACK;
SQL
