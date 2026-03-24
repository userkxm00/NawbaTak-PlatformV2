-- Atomically advances the queue for a salon:
-- marks the current in-progress/leading waiting entry as 'done',
-- promotes the next waiting entry to 'in_progress',
-- and compacts all remaining waiting positions.
CREATE OR REPLACE FUNCTION advance_queue(p_salon_id uuid, p_current_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next_id uuid;
  v_idx     int := 1;
  v_entry   record;
BEGIN
  UPDATE queue_entries
  SET status = 'done', completed_at = now()
  WHERE id = p_current_id
    AND salon_id = p_salon_id;

  SELECT id INTO v_next_id
  FROM queue_entries
  WHERE salon_id = p_salon_id
    AND status = 'waiting'
  ORDER BY position ASC
  LIMIT 1;

  IF v_next_id IS NOT NULL THEN
    UPDATE queue_entries
    SET status = 'in_progress', called_at = now()
    WHERE id = v_next_id;
  END IF;

  FOR v_entry IN
    SELECT id FROM queue_entries
    WHERE salon_id = p_salon_id AND status = 'waiting'
    ORDER BY position ASC
  LOOP
    UPDATE queue_entries SET position = v_idx WHERE id = v_entry.id;
    v_idx := v_idx + 1;
  END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION advance_queue(uuid, uuid) TO authenticated;
