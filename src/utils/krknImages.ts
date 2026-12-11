/**
 * Image reference constants for public krkn-hub images.
 *
 * Mirrors the krknctl configuration the operator backend uses
 * (quay_host/quay_org/quay_scenario_registry). Scenario images and the
 * trigger utility image are tags of this repository; the operator resolves
 * actual digests at run time, so these references are display identity only.
 */

/** Base repository for public krkn scenario images. */
export const KRKN_HUB_REPOSITORY = 'quay.io/krkn-chaos/krkn-hub-multiarch';

/**
 * Image used by trigger ("Wait for Trigger") nodes: the "trigger" tag of the
 * scenario repository. Keep in sync with the operator's TriggerNodeImage.
 */
export const TRIGGER_IMAGE = `${KRKN_HUB_REPOSITORY}:trigger`;
