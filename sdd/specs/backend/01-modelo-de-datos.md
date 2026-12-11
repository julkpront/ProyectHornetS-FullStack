# Modelo de datos

> **Especificación del proyecto.** Describe qué se construye y cómo. Si el código y esta spec se contradicen, se arregla uno de los dos en la misma PR.
> Los principios de diseño obligatorios están en `sdd/rules/backend/02-base-de-datos.md`.

## Esquema lógico (propuesta v0)

```
provinces        (code PK char(2), name, lat, lng)
sectors          (id PK, code UNIQUE, name)
products         (id PK, code UNIQUE, name, category, price_per_user_month numeric NULL)  -- precio = SUPUESTO
competitors      (id PK, code UNIQUE, name)

users            (id PK, email UNIQUE, password_hash, role ENUM[sales,admin], is_active, created_at, updated_at)

companies        (id PK, domain UNIQUE, name, employee_count int CHECK >0,
                  province_code FK, sector_id FK, lat, lng, is_synthetic bool, created_at, updated_at)
fingerprints     (id PK, company_id FK, scanned_by FK users NULL, scanned_at,
                  windows_signal ENUM[yes,no,unknown], m365_detected bool NULL,
                  competitor_id FK NULL, signals jsonb)
scores           (id PK, company_id FK, fingerprint_id FK NULL,
                  windows_probability numeric CHECK 0..1, created_at)
score_products   (score_id FK, product_id FK, probability numeric CHECK 0..1, rank smallint, PK(score_id, product_id))

leads            (id PK, company_id FK UNIQUE, owner_id FK users,
                  stage ENUM[new,contacted,demo,proposal,won,lost], created_at, updated_at)
lead_activities  (id PK, lead_id FK, user_id FK, type ENUM[note,call,email,meeting,stage_change], note, created_at)

campaigns        (id PK, name, kind ENUM[product,competitor], product_id FK NULL, competitor_id FK NULL,
                  created_by FK users, created_at)   -- CHECK coherente con kind
campaign_leads   (campaign_id FK, lead_id FK, PK(campaign_id, lead_id))

audit_log        (id bigserial PK, user_id FK NULL, action, entity, entity_id, created_at)
```

- Vista o consulta `latest_score` por empresa para listados y mapa.
- Partner derivado post-venta: **fuera del MVP**. Si se pide, columna opcional `referred_partner` en `leads` solo cuando `stage = won` `[POR CONFIRMAR]`.
- Catálogo de productos y competidores: se rellena con los productos de Hornetsecurity (p. ej. 365 Total Protection, Permission Manager, VM Backup, Security Awareness Service, DMARC Manager) y con los competidores que acuerden Data y Ciber `[POR CONFIRMAR con el cliente]`.

## Forecast (propuesta)
```
forecast_anual(empresa) = Σ_producto  probabilidad × employee_count × price_per_user_month × 12
```
Los precios son **supuestos configurables**, no datos oficiales de Hornetsecurity. La interfaz debe mostrar siempre "supuestos" junto a la cifra.

## Contrato de datos Data → Full Stack para el seed (propuesta)
Un registro por empresa sintética: `domain` (dominio **no real**; se sugiere TLD reservado de pruebas), `name`, `employee_count` (concentrado alrededor de 250–300 con algo de dispersión), `province_code`, `lat`, `lng` (dentro del territorio español, incluidas Canarias y Baleares), `sector_code` y las señales (`windows_signal`, `m365_detected`, `competitor_code`). Formato y canal de entrega: `[POR CONFIRMAR]`. Los scores se piden a la API de Data o se entregan precalculados `[POR CONFIRMAR]`.
