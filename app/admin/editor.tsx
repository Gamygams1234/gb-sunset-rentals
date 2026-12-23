import { catalog } from "../../lib/business";
import type { DB } from "../../lib/admin/data";
import { Color, Confirm, Preview } from "./widgets";
export function Editor({
  db,
  owner,
  preview,
}: {
  db: DB;
  owner: boolean;
  preview: boolean;
}) {
  const d = db.draft;
  const fields = (
    <>
      <input type="hidden" name="tab" value="editor" />
      <input type="hidden" name="rev" value={db.revision} />
    </>
  );
  return (
    <>
      <p>
        Save a draft to keep changes private. Preview it in this browser, then
        publish the saved version. Use sample content only.
      </p>
      {preview && (
        <>
          <form method="post" action="/manage">
            {fields}
            <button name="op" value="exit">
              Exit draft preview
            </button>
          </form>
          <Preview />
        </>
      )}
      <form method="post" action="/manage" encType="multipart/form-data">
        {fields}
        <div className="box">
          <h2>Homepage & brand</h2>
          <div className="gridOps">
            <label>
              Headline
              <input required name="headline" defaultValue={d.headline} />
            </label>
            <label>
              Accent line
              <input required name="accentText" defaultValue={d.accentText} />
            </label>
            <label>
              Introduction
              <textarea required name="subtitle" defaultValue={d.subtitle} />
            </label>
            <Color value={d.color} />
            <label>
              Public contact details
              <input name="contact" defaultValue={d.contact} />
            </label>
            <label>
              Service areas, separated by commas
              <textarea required name="areas" defaultValue={d.areas} />
            </label>
          </div>
        </div>
        <div className="box">
          <h2>Images & descriptions</h2>
          <p>
            JPEG, PNG or WebP up to 4 MB each. Include a description when
            replacing a photo.
          </p>
          {Object.entries(d.photos).map(([key, p]) => (
            <details key={key}>
              <summary>
                {catalog.find((c) => c.slug === key)?.name || "Homepage banner"}
              </summary>
              {p.url && (
                <div
                  role="img"
                  aria-label={p.alt}
                  style={{
                    background: "url(" + p.url + ") center / contain no-repeat",
                    height: 150,
                  }}
                />
              )}
              <label>
                Replace image
                <input
                  type="file"
                  name={"file" + key}
                  accept="image/jpeg,image/png,image/webp"
                />
              </label>
              <label>
                Image description
                <input name={"alt" + key} defaultValue={p.alt} />
              </label>
              {p.url && (
                <label>
                  <input type="checkbox" name={"clear" + key} /> Use original
                  photo
                </label>
              )}
              {key !== "hero" && (
                <label>
                  Trailer description
                  <textarea
                    name={"description" + key}
                    defaultValue={d.descriptions[key]}
                  />
                </label>
              )}
            </details>
          ))}
        </div>
        <div className="box">
          <h2>Frequently asked questions</h2>
          {d.faq.map((a, i) => (
            <details key={i}>
              <summary>{a.question}</summary>
              <label>
                Question
                <input name={"q" + i} defaultValue={a.question} />
              </label>
              <label>
                Answer
                <textarea rows={4} name={"a" + i} defaultValue={a.answer} />
              </label>
            </details>
          ))}
        </div>
        <div className="actions">
          <button name="op" value="draft">
            Save draft
          </button>
          <button className="primary" name="op" value="preview">
            Save & preview
          </button>
        </div>
      </form>
      {owner && (
        <div className="box">
          <h2>Publishing</h2>
          <p>
            Saved draft · {d.headline} {d.accentText}
          </p>
          <form method="post" action="/manage">
            {fields}
            <Confirm name="op" value="publish" label="Publish saved draft" />
          </form>
          {db.history.map((v, i) => (
            <form method="post" action="/manage" key={i}>
              {fields}
              <input type="hidden" name="op" value="restore" />
              <p>
                {v.headline} {v.accentText}
              </p>
              <Confirm
                name="index"
                value={String(i)}
                label={"Restore version " + (db.history.length - i)}
              />
            </form>
          ))}
        </div>
      )}
    </>
  );
}
