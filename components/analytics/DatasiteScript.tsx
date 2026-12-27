"use client";

const DATASITE_WEBSITE_ID = "63afd4af-bdd9-4178-b29b-34fb49d4b4dd";

export default function DatasiteScript() {
  return (
    <>
      <script
        defer
        src="https://app.datasite.sh/script.js"
        data-website-id={DATASITE_WEBSITE_ID}
        data-performance="true"
        data-do-not-track="true"
        data-no-visitor-id="true"
      />
      <script
        defer
        src="https://app.datasite.sh/recorder.js"
        data-website-id={DATASITE_WEBSITE_ID}
      />
    </>
  );
}
