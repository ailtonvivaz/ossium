"use client";

const DATASITE_WEBSITE_ID = "d27ca4eb-8651-43ae-accf-9c53f38955bb";

export default function DatasiteScript() {
  return (
    <>
      <script
        defer
        src="https://app.betterumami.com/script.js"
        data-website-id={DATASITE_WEBSITE_ID}
      />
      <script
        defer
        src="https://app.betterumami.com/recorder.js"
        data-website-id={DATASITE_WEBSITE_ID}
      />
    </>
  );
}
