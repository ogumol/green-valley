export function Landscape({
  roads = true,
  geography = true,
}: {
  roads?: boolean;
  geography?: boolean;
}) {
  return (
    <g style={{ fill: "none", stroke: "#1a6b3c", strokeWidth: 2 }}>
      {geography && (
        <path
          d="M77 72 L316 55 576 59 802 72 845 300 807 570 576 583 305 579 86 539 77 300Z"
          strokeDasharray="6 4"
        />
      )}
      {roads && (
        <g stroke="#c1ccba" strokeWidth="16">
          <line x1="305" y1="55" x2="305" y2="579" />
          <line x1="575" y1="59" x2="575" y2="583" />
          <line
            x1="77"
            y1="299"
            x2="887"
            y2="299"
            strokeWidth={16}
            strokeLinecap="round"
          />
          <path
            d="M305 55V579M575 59V583M77 299H887"
            stroke="#fff"
            strokeWidth="1.5"
            strokeDasharray="7 6"
          />
          <text x="853" y="327" stroke="none" fill="#204839" fontSize="14">
            Gate
          </text>
        </g>
      )}
      {geography && (
        <>
          <defs>
            <pattern
              id="village"
              width="9"
              height="9"
              patternUnits="userSpaceOnUse"
            >
              <path d="M0 9L9 0" stroke="#829e81" strokeWidth="1" />
            </pattern>
          </defs>
          <rect
            x="16"
            y="11"
            width="262"
            height="42"
            fill="url(#village)"
            stroke="none"
          />
          <path
            d="M16 483L80 516L80 545Q220 570 318 624H16Z"
            fill="#addbe5"
            stroke="none"
          />
          <g stroke="none" fill="#163f36" fontSize="15" fontWeight="bold">
            <text x="29" y="39">
              Village · houses
            </text>
            <text x="30" y="611">
              River · low ground
            </text>
            <rect x="840" y="150" width="32" height="32" rx="4" />
            <path d="M860 154L849 167H855L852 178L863 164H857Z" fill="#fff" />
            <text x="856" y="202" textAnchor="middle" fontSize="13">
              Substation
            </text>
          </g>
        </>
      )}
    </g>
  );
}
