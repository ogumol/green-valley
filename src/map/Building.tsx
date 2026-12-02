// Original roof-plan symbols, drawn locally so that export never depends on remote images.
export function Building({ code }: { code: string }) {
  const roof = "#9aada2",
    light = "#cadaCa",
    ink = "#687f74";
  const silo = (
    <g fill="#c7d4be" stroke={ink}>
      <circle cx="-19" cy="-2" r="6" />
      <circle cx="-19" cy="12" r="6" />
      <path d="M-23 -2h8m-8 14h8" />
    </g>
  );
  return (
    <g stroke={ink} strokeWidth="1.1" strokeLinejoin="round">
      {code === "A3" ? (
        <g>
          {[-19, -4, 11].map((x) => (
            <g key={x}>
              <path d={`M${x} -13l6 -4 6 4v30h-12z`} fill="#bdd5ad" />
              <path
                d={`M${x + 6} -16v33m-6 -23h12m-12 8h12m-12 8h12`}
                fill="none"
              />
            </g>
          ))}
        </g>
      ) : code === "C2" ? (
        <g>
          {[-12, 8].map((x) => (
            <g key={x}>
              <circle cx={x} cy="-5" r="9" fill="#acc6c3" />
              <circle cx={x} cy="-5" r="6" fill="none" />
              <path d={`M${x - 6} -5h12`} />
            </g>
          ))}
          <rect x="-20" y="7" width="38" height="9" fill={roof} />
          <path d="M-15 11h20" />
        </g>
      ) : (
        <g>
          <rect x="-10" y="-13" width="32" height="30" fill={roof} />
          <path d="M-7 -10h26v23H-7z" fill={light} />
          {[-3, 4, 11].map((x) => (
            <path key={x} d={`M${x} -9v22`} opacity=".55" />
          ))}
          {["A1", "A2", "A4", "B2"].includes(code) ? (
            silo
          ) : (
            <g>
              <rect x="-23" y="-9" width="10" height="25" fill="#a9b5b1" />
              <path d="M-21 -4h6m-6 7h6m-6 7h6" />
            </g>
          )}
        </g>
      )}
    </g>
  );
}
