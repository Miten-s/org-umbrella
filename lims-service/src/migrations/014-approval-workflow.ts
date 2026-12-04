import { QueryInterface } from "sequelize";

const SETUP_TABLES = [
  "lims_specifications",
  "lims_analyses",
  "lims_test_groups",
  "lims_stocks"
];

/** Inspection Plan approval workflow (client "Guidance for Approval Workflow"): plan final
 * status + e-sign, ordered personnel steps, one sign-off row per person per record (INSPECTOR). */
export const up = async (queryInterface: QueryInterface) => {
  const db = queryInterface.sequelize;
  await db.query(`
    ALTER TABLE public.lims_inspection_plans
      ADD COLUMN IF NOT EXISTS inspection_for character varying(30) NOT NULL DEFAULT 'Approved',
      ADD COLUMN IF NOT EXISTS e_sign boolean NOT NULL DEFAULT false;

    ALTER TABLE public.lims_inspection_personnel
      ADD COLUMN IF NOT EXISTS order_no integer,
      ADD COLUMN IF NOT EXISTS inspection_status character varying(20) NOT NULL DEFAULT 'Approved';

    UPDATE public.lims_inspection_personnel p
       SET order_no = o.n
      FROM (SELECT id, row_number() OVER (PARTITION BY inspection_plan_id ORDER BY created_at, id) AS n
              FROM public.lims_inspection_personnel) o
     WHERE o.id = p.id AND p.order_no IS NULL;

    CREATE TABLE IF NOT EXISTS public.lims_inspectors (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      table_name character varying(50) NOT NULL,
      record_key uuid NOT NULL,
      inspection_plan_id uuid
        REFERENCES public.lims_inspection_plans(id) ON UPDATE CASCADE ON DELETE SET NULL,
      cycle integer NOT NULL DEFAULT 1,
      order_no integer NOT NULL DEFAULT 1,
      type character varying(10),
      person_id uuid,
      role_id uuid,
      inspection_status character varying(20) NOT NULL,
      status character varying(20) NOT NULL DEFAULT 'Pending',
      old_status character varying(30),
      inspection_text text,
      done_date timestamp with time zone,
      done_by character varying(100),
      done_by_name character varying(200),
      inspection_assigned_by character varying(100),
      inspection_reason text,
      modified_by character varying(100),
      created_at timestamp with time zone NOT NULL DEFAULT now(),
      updated_at timestamp with time zone NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS lims_inspectors_record_idx
      ON public.lims_inspectors (table_name, record_key, cycle);
    CREATE INDEX IF NOT EXISTS lims_inspectors_pending_person_idx
      ON public.lims_inspectors (status, person_id);
    CREATE INDEX IF NOT EXISTS lims_inspectors_pending_role_idx
      ON public.lims_inspectors (status, role_id);
  `);

  await db.query(`
    ALTER TABLE public.lims_audit_logs DROP CONSTRAINT IF EXISTS lims_audit_logs_action_check;
    ALTER TABLE public.lims_audit_logs ADD CONSTRAINT lims_audit_logs_action_check CHECK (action IN
      ('CREATE', 'UPDATE', 'DELETE', 'RESTORE', 'CANCEL', 'REACTIVATE', 'APPROVE', 'REJECT'));
  `);

  for (const table of SETUP_TABLES) {
    await db.query(`
      ALTER TABLE public.${table}
        ADD COLUMN IF NOT EXISTS status character varying(30) NOT NULL DEFAULT 'Authorized',
        ADD COLUMN IF NOT EXISTS expected_status character varying(20),
        ADD COLUMN IF NOT EXISTS inspection_plan_id uuid
          REFERENCES public.lims_inspection_plans(id) ON UPDATE CASCADE ON DELETE SET NULL;
    `);
  }

  // Instruments already use `status_id` for their calibration status pick list.
  await db.query(`
    ALTER TABLE public.lims_instruments
      ADD COLUMN IF NOT EXISTS approval_status character varying(30) NOT NULL DEFAULT 'Authorized',
      ADD COLUMN IF NOT EXISTS expected_status character varying(20),
      ADD COLUMN IF NOT EXISTS inspection_plan_id uuid
        REFERENCES public.lims_inspection_plans(id) ON UPDATE CASCADE ON DELETE SET NULL;

    ALTER TABLE public.lims_samples
      ALTER COLUMN status TYPE character varying(30),
      ALTER COLUMN status SET DEFAULT 'In-Process',
      ADD COLUMN IF NOT EXISTS expected_status character varying(20),
      ADD COLUMN IF NOT EXISTS sop_number character varying(100),
      ADD COLUMN IF NOT EXISTS inspection_plan_id uuid
        REFERENCES public.lims_inspection_plans(id) ON UPDATE CASCADE ON DELETE SET NULL;

    UPDATE public.lims_samples SET status = 'In-Process' WHERE status IN ('Open', 'Complete');
  `);

  // Analyses that already name a plan start their approval now; the rest have none → Authorized.
  await db.query(`
    INSERT INTO public.lims_inspectors
      (table_name, record_key, inspection_plan_id, order_no, type, person_id, role_id,
       inspection_status, inspection_reason)
    SELECT 'analysis', a.id, a.inspection_plan_id, p.order_no, p.inspection_type,
           p.person_id, p.role_id, p.inspection_status, 'Approval workflow introduced'
      FROM public.lims_analyses a
      JOIN public.lims_inspection_personnel p ON p.inspection_plan_id = a.inspection_plan_id
     WHERE a.is_deleted = false
       AND NOT EXISTS (SELECT 1 FROM public.lims_inspectors i
                        WHERE i.table_name = 'analysis' AND i.record_key = a.id);

    UPDATE public.lims_analyses a
       SET status = 'In-Progress',
           expected_status = (SELECT i.inspection_status FROM public.lims_inspectors i
                               WHERE i.table_name = 'analysis' AND i.record_key = a.id
                               ORDER BY i.order_no LIMIT 1)
     WHERE EXISTS (SELECT 1 FROM public.lims_inspectors i
                    WHERE i.table_name = 'analysis' AND i.record_key = a.id);
  `);
};
