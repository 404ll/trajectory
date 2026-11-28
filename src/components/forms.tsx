"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ExperienceData } from "@/lib/rules";
export function MutationForm({
  endpoint,
  values = {},
  children,
  label = "保存",
  build,
}: {
  endpoint: string;
  values?: Record<string, unknown>;
  children?: React.ReactNode;
  label?: string;
  build?: (form: FormData) => Record<string, unknown>;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const submission = useRef<string | null>(null);
  const router = useRouter();
  return (
    <form
      className="stack"
      onChange={() => {
        if (!busy) submission.current = null;
      }}
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        setBusy(true);
        setMessage("");
        submission.current ??= crypto.randomUUID();
        const fields = new FormData(form);
        try {
          const body = build ? build(fields) : Object.fromEntries(fields);
          const res = await fetch(`/api/data/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...values,
              ...body,
              submissionId: submission.current,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setMessage(
              `${data.error?.message ?? "保存失败"}（${data.error?.code ?? res.status}）`,
            );
          } else {
            setMessage("已保存");
            submission.current = null;
            router.refresh();
          }
        } catch (error) {
          setMessage(
            error instanceof RangeError
              ? "发生时间无效，请检查日期和时区。"
              : "连接失败；重试将复用本次提交标识。",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>{children}</fieldset>
      <div className="row">
        <button className="button" disabled={busy} type="submit">
          {busy ? "保存中…" : label}
        </button>
        <span role="status">{message}</span>
      </div>
    </form>
  );
}
export function AnnotationForm({
  experienceId,
  knownVersionId,
}: {
  experienceId: string;
  knownVersionId: string;
}) {
  return (
    <MutationForm
      endpoint="annotations"
      values={{ experienceId, knownVersionId }}
      label="保存补充"
    >
      <label>
        用户补充
        <textarea
          name="body"
          required
          maxLength={12000}
          rows={4}
          placeholder="补充背景、纠正结论或说明自己的理解。"
        />
      </label>
    </MutationForm>
  );
}
export function CorrectionForm({
  experienceId,
  knownVersionId,
  data,
  projects,
}: {
  experienceId: string;
  knownVersionId: string;
  data: Omit<ExperienceData, "evidence"> & {
    evidence: ExperienceData["evidence"];
  };
  projects: { id: string; name: string }[];
}) {
  return (
    <MutationForm
      endpoint="experiences"
      values={{ experienceId, knownVersionId }}
      label="保存为新版本"
      build={(form) => ({
        data: {
          ...data,
          title: form.get("title"),
          summary: form.get("summary"),
          occurredAt: new Date(String(form.get("occurredAt"))).toISOString(),
          projectId: form.get("projectId") || null,
        },
      })}
    >
      <label>
        标题
        <input
          name="title"
          defaultValue={data.title}
          required
          maxLength={160}
        />
      </label>
      <label>
        摘要
        <textarea
          name="summary"
          defaultValue={data.summary}
          required
          maxLength={12000}
          rows={6}
        />
      </label>
      <label>
        发生时间（带时区）
        <input
          name="occurredAt"
          defaultValue={data.occurredAt}
          required
          pattern=".*(Z|[+-][0-9]{2}:[0-9]{2})$"
        />
      </label>
      <label>
        项目
        <select name="projectId" defaultValue={data.projectId ?? ""}>
          <option value="">未归类</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </label>
    </MutationForm>
  );
}
export function ConnectionForm() {
  return (
    <MutationForm
      endpoint="connections"
      label="启用逻辑接入"
      build={(form) => ({
        name: form.get("name"),
        clientId: form.get("clientId"),
        permissions: form.getAll("permissions"),
      })}
    >
      <label>
        接入名称
        <input name="name" required maxLength={100} placeholder="例如 Codex" />
      </label>
      <label>
        OAuth client_id
        <input name="clientId" required maxLength={2048} autoComplete="off" />
      </label>
      <p>只填写身份标识，无需令牌或客户端密钥。</p>
      {[
        ["experience:read", "读取经历"],
        ["experience:write", "记录经历"],
        ["report:write", "保存周报"],
      ].map(([value, label]) => (
        <label className="check" key={value}>
          <input
            type="checkbox"
            name="permissions"
            value={value}
            defaultChecked
          />
          {label}
        </label>
      ))}
    </MutationForm>
  );
}
export function RevokeButton({ connectionId }: { connectionId: string }) {
  return (
    <MutationForm
      endpoint="revoke"
      values={{ connectionId }}
      label="停用连接"
    />
  );
}
