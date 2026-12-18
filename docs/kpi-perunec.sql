-- PeruNec Electronic S.A.C. KPI (PostgreSQL 18)
-- Variables psql requeridas:
--   kpi_from, kpi_to: timestamps semiabiertos [from,to)
-- Periodicidad sugerida: ventana diaria/semanal/mensual elegida por el informe.
-- Ejemplo: psql -v kpi_from='2026-12-01 00:00:00' -v kpi_to='2027-01-01 00:00:00' -f docs/kpi-perunec.sql
-- Ejecutar solo sobre dataset de auditoría/prueba identificado.
-- K1/K2 identifican venta online por sales.user_id IS NOT NULL; presenciales,
-- típicamente user_id NULL, siempre se incluyen en denominador K1.
-- Cancelación: status contiene 'CANCEL', sin distinguir mayúsculas.
-- K3 usa shipment_events.status='ENTREGADO' y created_at como entrega efectiva;
-- se incluyen solo filas con estimated_delivery y evento efectivo disponibles.
-- K4 mide desde sales.sale_date hasta el primer evento ENTREGADO; solo entregadas.
-- K6 usa unidades product_units VENDIDO enlazadas a sale_item_id; denominador
-- solo las cantidades de productos products.requires_serial=true.
-- K8 requiere tabla externa de monitoreo (ver 15-resultados-kpi.md); no se
-- inventa una serie dentro de las tablas del negocio.

\if :{?kpi_from}
\else
\echo 'ERROR: indicar -v kpi_from='
\quit
\endif
\if :{?kpi_to}
\else
\echo 'ERROR: indicar -v kpi_to='
\quit
\endif

WITH
params AS (
  SELECT :'kpi_from'::timestamp AS from_at, :'kpi_to'::timestamp AS to_at
),
window_sales AS (
  SELECT s.* FROM sales s CROSS JOIN params p
  WHERE s.sale_date >= p.from_at AND s.sale_date < p.to_at
),
sales_amount AS (
  SELECT
    COALESCE(SUM(total_amount) FILTER (WHERE user_id IS NOT NULL AND COALESCE(status,'') NOT ILIKE '%CANCEL%'),0) AS online_amount,
    COALESCE(SUM(total_amount) FILTER (WHERE COALESCE(status,'') NOT ILIKE '%CANCEL%'),0) AS all_amount,
    COUNT(*) FILTER (WHERE user_id IS NOT NULL AND COALESCE(status,'') NOT ILIKE '%CANCEL%') AS online_count
  FROM window_sales
),
delivery_rows AS (
  SELECT s.id, s.sale_date, s.estimated_delivery, d.delivered_at
  FROM window_sales s
  JOIN envios e ON e.sale_id=s.id
  JOIN LATERAL (
    SELECT MIN(se.created_at) AS delivered_at
    FROM shipment_events se
    WHERE se.sale_id=s.id AND UPPER(se.status)='ENTREGADO'
  ) d ON d.delivered_at IS NOT NULL
  WHERE COALESCE(s.status,'') NOT ILIKE '%CANCEL%'
    AND lower(e.estado)='entregado'
),
delivery_kpi AS (
  SELECT
    COUNT(*) FILTER (WHERE estimated_delivery IS NOT NULL) AS eligible,
    COUNT(*) FILTER (WHERE estimated_delivery IS NOT NULL AND delivered_at <= estimated_delivery) AS on_time,
    COUNT(*) AS delivered_with_effective,
    AVG(EXTRACT(EPOCH FROM (delivered_at-sale_date))/3600.0) AS avg_hours
  FROM delivery_rows
),
product_kpi AS (
  SELECT COUNT(*) FILTER (WHERE active) AS active_products,
         COUNT(*) FILTER (WHERE active AND stock <= minimum_stock) AS critical_products
  FROM products
),
serial_kpi AS (
  SELECT COALESCE(SUM(si.quantity) FILTER (WHERE p.requires_serial),0) AS serial_required_units,
         COALESCE(SUM(LEAST(si.quantity,COALESCE(u.serialized_units,0))) FILTER (WHERE p.requires_serial),0) AS serialized_units
  FROM sale_items si
  JOIN window_sales s ON s.id=si.sale_id
  JOIN products p ON p.id=si.product_id
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::integer AS serialized_units
    FROM product_units pu
    WHERE pu.sale_item_id=si.id AND UPPER(pu.status)='VENDIDO' AND pu.sold_at IS NOT NULL
  ) u ON true
  WHERE COALESCE(s.status,'') NOT ILIKE '%CANCEL%'
),
claim_kpi AS (
  SELECT COUNT(*) FILTER (WHERE COALESCE(s.status,'') NOT ILIKE '%CANCEL%') AS eligible_sales,
         COUNT(*) FILTER (WHERE COALESCE(s.status,'') NOT ILIKE '%CANCEL%' AND EXISTS (
           SELECT 1 FROM claims c WHERE c.sale_id=s.id
         )) AS sales_with_claim
  FROM window_sales s
),
metrics AS (
  SELECT 'K1'::text AS kpi, CASE WHEN all_amount=0 THEN NULL ELSE ROUND(100*online_amount/all_amount,2) END AS value,
         '%'::text AS unit, online_amount::numeric AS numerator, all_amount::numeric AS denominator
  FROM sales_amount
  UNION ALL
  SELECT 'K2', CASE WHEN online_count=0 THEN NULL ELSE ROUND(online_amount/online_count,2) END,
         'moneda/venta', online_amount, online_count::numeric FROM sales_amount
  UNION ALL
  SELECT 'K3', CASE WHEN eligible=0 THEN NULL ELSE ROUND(100.0*on_time/eligible,2) END,
         '%', on_time::numeric, eligible::numeric FROM delivery_kpi
  UNION ALL
  SELECT 'K4', ROUND(avg_hours::numeric,2), 'horas', NULL::numeric, delivered_with_effective::numeric FROM delivery_kpi
  UNION ALL
  SELECT 'K5', CASE WHEN active_products=0 THEN NULL ELSE ROUND(100.0*critical_products/active_products,2) END,
         '%', critical_products::numeric, active_products::numeric FROM product_kpi
  UNION ALL
  SELECT 'K6', CASE WHEN serial_required_units=0 THEN NULL ELSE ROUND(100.0*serialized_units/serial_required_units,2) END,
         '%', serialized_units::numeric, serial_required_units::numeric FROM serial_kpi
  UNION ALL
  SELECT 'K7', CASE WHEN eligible_sales=0 THEN NULL ELSE ROUND(100.0*sales_with_claim/eligible_sales,2) END,
         '%', sales_with_claim::numeric, eligible_sales::numeric FROM claim_kpi
)
SELECT kpi,value,unit,numerator,denominator,:'kpi_from' AS period_from,:'kpi_to' AS period_to
FROM metrics ORDER BY kpi;
