import { View } from "nitro-ui-renderer";

const KRAFT = "#e0a468";
const INK = "#2a1608";

function Eye() {
  return (
    <View layout={{ width: 7, height: 11 }} style={{ background: INK, cornerRadius: 3.5 }}>
      <View
        layout={{ position: "absolute", top: 2, left: 3, width: 2, height: 2 }}
        style={{ background: "#fff6ea", cornerRadius: 1 }}
      />
    </View>
  );
}

function Cheek() {
  return (
    <View layout={{ width: 8, height: 5 }} style={{ background: "#e58a6b", cornerRadius: 2.5 }} />
  );
}

/** The Cardboard theme's mascot: the box from the app icon. */
export function CardboardBuddy() {
  return (
    <View layout={{ width: 76, alignItems: "center" }}>
      <View layout={{ width: 76, height: 14 }} style={{ background: "#f8ddbb", cornerRadius: 4 }} />
      <View
        layout={{ width: 66, height: 48, alignItems: "center", justifyContent: "center", gap: 2 }}
        style={{ background: KRAFT, cornerRadius: 5 }}
      >
        <View layout={{ flexDirection: "row", gap: 16 }}>
          <Eye />
          <Eye />
        </View>
        <View layout={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Cheek />
          <View layout={{ width: 8, height: 2 }} style={{ background: INK, cornerRadius: 1 }} />
          <Cheek />
        </View>
      </View>
    </View>
  );
}
