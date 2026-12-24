import { QueryInterface } from "sequelize";

/** Sample Templates can also default the inspection plan, SOP number and stock batch; calibrations
 * get "every N" for their plan and a list of related tests; and a specification's text limit can
 * hold a long paragraph (the specification shown for a Blank component). */
export const up = async (queryInterface: QueryInterface) => {
  await queryInterface.sequelize.query(`
    ALTER TABLE public.lims_sample_templates
      ADD COLUMN IF NOT EXISTS inspection_plan_id uuid
        REFERENCES public.lims_inspection_plans(id) ON UPDATE CASCADE ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS sop_number character varying(100),
      ADD COLUMN IF NOT EXISTS stock_batch_id uuid
        REFERENCES public.lims_stock_batches(id) ON UPDATE CASCADE ON DELETE SET NULL;

    ALTER TABLE public.lims_spec_limits ALTER COLUMN text TYPE text;

    ALTER TABLE public.lims_calibrations
      ADD COLUMN IF NOT EXISTS plan_interval integer;

    CREATE TABLE IF NOT EXISTS public.lims_calibration_tests (
      id uuid PRIMARY KEY,
      calibration_id uuid NOT NULL
        REFERENCES public.lims_calibrations(id) ON UPDATE CASCADE ON DELETE CASCADE,
      analysis_id uuid NOT NULL
        REFERENCES public.lims_analyses(id) ON UPDATE CASCADE,
      sort_order integer,
      created_at timestamp with time zone NOT NULL DEFAULT now(),
      updated_at timestamp with time zone NOT NULL DEFAULT now(),
      UNIQUE (calibration_id, analysis_id)
    );
  `);
};
