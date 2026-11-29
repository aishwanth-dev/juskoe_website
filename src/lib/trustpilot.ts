/**
 * Trustpilot TrustBox settings, in one place.
 *
 * WHERE TO PASTE: in Trustpilot Business, open Integrations > TrustBox library, pick a widget and copy its code.
 * From that code copy these values into this file:
 *   data-businessunit-id  ->  businessUnitId
 *   data-template-id      ->  templateId
 *   data-style-height     ->  styleHeight (optional)
 *   data-theme            ->  theme ("light" or "dark", optional)
 * Alternatively paste the whole `<div class="trustpilot-widget" ...>...</div>` snippet into `embedHtml`
 * (any <script> tag in it is dropped; the loader script is added by `TrustpilotWidget`).
 *
 * Until `embedHtml`, or both `businessUnitId` and `templateId`, are filled, the site shows an honest zero state
 * ("No reviews yet") with a "Review us on Trustpilot" link. Nothing else needs editing.
 */
export interface TrustpilotConfig {
  businessUnitId: string;
  templateId: string;
  reviewUrl: string;
  embedHtml: string;
  locale: string;
  styleHeight: string;
  theme: string;
}

export const TRUSTPILOT: TrustpilotConfig = {
  businessUnitId: "",
  templateId: "",
  reviewUrl: "https://www.trustpilot.com/review/juskoe.com",
  embedHtml: "",
  locale: "en-US",
  styleHeight: "52px",
  theme: "dark",
};

/** The official TrustBox loader. Loaded once, and only when the widget is configured. */
export const TRUSTPILOT_SCRIPT_SRC = "https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js";
