import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { usePark } from "../data/store";
import { rpc } from "../data/client";
import { bases, quantity, type Post } from "../data/model";
import { Field, SubmitForm, Heading, Tag, Empty, val, num } from "./ui";
const specifications = [
  "Frequency",
  "Availability period",
  "Composition",
  "Physical and chemical properties",
  "Quality requirements",
  "Transport conditions",
  "Legal considerations",
];
function Editor({ post, company }: { post?: Post; company: string }) {
  const { state } = usePark();
  const units = state.catalog.filter((c) => c.kind === "Unit").map((c) => c.id);
  return (
    <SubmitForm
      label={post ? "Update publication" : "Publish resource"}
      action={(f) =>
        rpc("save_post", {
          company,
          post: post?.id ?? null,
          payload: {
            kind: val(f, "kind"),
            title: val(f, "title"),
            resource: val(f, "resource"),
            unit: val(f, "unit"),
            quantity: num(f, "quantity"),
            description: val(f, "description"),
            basis: val(f, "basis"),
            status: val(f, "status"),
            spec: Object.fromEntries(
              [...specifications, "Category"].map((k) => [k, val(f, k)]),
            ),
          },
        })
      }
    >
      <div className="fields">
        {[
          ["kind", ["Offer", "Request"], post?.kind],
          ["unit", units, post?.unit],
          ["basis", bases, post?.basis ?? "unknown"],
          ["status", ["Open", "Closed"], post?.status],
        ].map(([k, opts, v]) => (
          <Field label={String(k)} key={String(k)}>
            <select name={String(k)} defaultValue={String(v ?? "")}>
              {(opts as string[]).map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
        ))}
      </div>
      <Field label="Category">
        <select name="Category" defaultValue={post?.spec.Category ?? ""}>
          <option value="">Unclassified</option>
          {state.catalog
            .filter((c) => c.kind === "Category")
            .map((c) => (
              <option key={c.id}>{c.id}</option>
            ))}
        </select>
      </Field>
      <Field label="Publication title">
        <input
          name="title"
          defaultValue={post?.title}
          maxLength={150}
          required
        />
      </Field>
      <div className="fields">
        <Field label="Resource">
          <input
            name="resource"
            defaultValue={post?.resource}
            maxLength={80}
            required
          />
        </Field>
        <Field label="Net quantity available or needed">
          <input
            type="number"
            step="any"
            min=".0000001"
            name="quantity"
            defaultValue={post?.quantity ?? ""}
            placeholder="Unknown"
          />
        </Field>
      </div>
      <Field label="Description">
        <textarea name="description" defaultValue={post?.description} />
      </Field>
      <details>
        <summary>Technical specifications</summary>
        {specifications.map((k) => (
          <Field key={k} label={k}>
            <input name={k} defaultValue={post?.spec[k]} />
          </Field>
        ))}
      </details>
    </SubmitForm>
  );
}
export function Market() {
  const { state, member } = usePark(),
    [params, setParams] = useSearchParams(),
    [text, setText] = useState(""),
    [co, setCo] = useState(""),
    [kind, setKind] = useState(""),
    [status, setStatus] = useState("");
  const post = state.posts.find((p) => p.id === params.get("post"));
  const id = member?.company_id;
  const items = state.posts.filter(
    (p) =>
      (!co || p.company_id === co) &&
      (!kind || p.kind === kind) &&
      (!status || p.status === status) &&
      (p.title + " " + p.resource).toLowerCase().includes(text.toLowerCase()),
  );
  if (post)
    return (
      <>
        <Link to="/market">All publications</Link>
        <Heading
          title={post.title}
          sub={post.company_id + " · " + post.kind + " · " + post.resource}
        />
        <div className="two">
          <section className="panel pad">
            <Tag>{post.status}</Tag>
            <h2>{quantity(post.quantity, post.unit)}</h2>
            <p>{post.description}</p>
            <dl>
              {Object.entries({
                ...post.spec,
                "Data classification": post.basis,
                Published: post.created_at
                  ? new Date(post.created_at).toLocaleDateString("en-GB")
                  : "Sample record",
                Updated: post.updated_at
                  ? new Date(post.updated_at).toLocaleDateString("en-GB")
                  : "Sample record",
              })
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
            {id === post.company_id && id && (
              <details>
                <summary>Edit publication</summary>
                <Editor post={post} company={id} />
              </details>
            )}
            {id && post.status === "Open" && (
              <Link className="btn" to={"/agreements?origin=" + post.id}>
                Propose exchange
              </Link>
            )}
          </section>
          <section className="panel pad">
            <h2>Discussion</h2>
            {state.comments
              .filter((c) => c.post_id === post.id)
              .map((c) => (
                <article key={c.id}>
                  <b>{c.company_id}</b>
                  <p>{c.body}</p>
                  {id && <Report post={post.id} comment={c.id} />}
                </article>
              ))}
            {!state.comments.some((c) => c.post_id === post.id) && (
              <Empty>No comments yet.</Empty>
            )}
            {id && post.status === "Open" ? (
              <SubmitForm
                label="Post comment"
                action={(f) =>
                  rpc("add_comment", {
                    company: id,
                    post: post.id,
                    message: val(f, "message"),
                  })
                }
              >
                <Field label="Comment">
                  <textarea name="message" required maxLength={2400} />
                </Field>
              </SubmitForm>
            ) : (
              <p className="muted">
                Sign in with an authorized company account to participate.
              </p>
            )}
            {id && <Report post={post.id} />}
          </section>
        </div>
      </>
    );
  return (
    <>
      <Heading
        title="Marketplace"
        sub="Browse resource offers and needs across the park."
      />{" "}
      {id && (
        <details className="panel pad">
          <summary>New publication</summary>
          <Editor company={id} />
        </details>
      )}
      <div className="filters">
        <label>
          <Search size={16} />
          <input
            aria-label="Search resources"
            placeholder="Search resources"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        {[
          [co, setCo, "All companies", state.companies.map((c) => c.id)],
          [kind, setKind, "All types", ["Offer", "Request"]],
          [status, setStatus, "All statuses", ["Open", "Closed"]],
        ].map(([v, set, label, opts]) => (
          <select
            key={String(label)}
            aria-label={String(label)}
            value={String(v)}
            onChange={(e) => (set as (x: string) => void)(e.target.value)}
          >
            <option value="">{String(label)}</option>
            {(opts as string[]).map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ))}
      </div>
      <div className="cards">
        {items.map((p) => (
          <button
            className="card"
            key={p.id}
            onClick={() => setParams({ post: p.id })}
          >
            <div className="spread">
              <b className="code">{p.company_id}</b>
              <Tag>{p.kind}</Tag>
            </div>
            <h2>{p.title}</h2>
            <p>{quantity(p.quantity, p.unit)}</p>
            <small>
              {p.status} · {p.basis}
            </small>
          </button>
        ))}
      </div>
      {!items.length && <Empty>No publications match these filters.</Empty>}
    </>
  );
}
function Report({ post, comment }: { post: string; comment?: string }) {
  return (
    <details>
      <summary>Report content</summary>
      <SubmitForm
        label="Submit report"
        action={(f) =>
          rpc("report_content", {
            post,
            comment_id: comment ?? null,
            reason: val(f, "reason"),
          })
        }
      >
        <Field label="Reason">
          <input name="reason" required maxLength={800} />
        </Field>
      </SubmitForm>
    </details>
  );
}
