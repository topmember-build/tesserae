package tesserae

import (
	"strings"
	"testing"

	"gno.land/p/tesserae/core/v0"
)

// Realm tests that need no chain context. The fairness logic itself is
// tested in p/tesserae/core/v0, where no caller mocking is required at all.

func TestParseID(t *testing.T) {
	cases := []struct {
		in   string
		want int
		ok   bool
	}{
		{"0", 0, true},
		{"12", 12, true},
		{"", 0, false},
		{"1a", 0, false},
		{"-1", 0, false},
		{"1234567890", 0, false}, // longer than any realistic pool id
	}
	for _, c := range cases {
		got, ok := parseID(c.in)
		if ok != c.ok {
			t.Fatalf("parseID(%q): ok = %v, want %v", c.in, ok, c.ok)
		}
		if ok && got != c.want {
			t.Fatalf("parseID(%q) = %d, want %d", c.in, got, c.want)
		}
	}
}

func TestMdCellKeepsTablesIntact(t *testing.T) {
	if got := mdCell("a|b\nc"); got != "a\\|b c" {
		t.Fatalf("got %q", got)
	}
	if got := mdCell("a]b [c"); got != "a\\]b \\[c" {
		t.Fatalf("brackets must not close a link: got %q", got)
	}
}

func TestShortAddress(t *testing.T) {
	long := address("g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv")
	if got := short(long); got != "g1magld5p...8hlv" {
		t.Fatalf("got %q", got)
	}
	if short(address("g1short")) != "g1short" {
		t.Fatal("short addresses should pass through")
	}
}

func TestHex32(t *testing.T) {
	var b [32]byte
	b[0] = 0x01
	b[31] = 0xff
	got := hex32(b)
	if len(got) != 64 {
		t.Fatalf("expected 64 hex chars, got %d", len(got))
	}
	if got[:2] != "01" || got[62:] != "ff" {
		t.Fatalf("unexpected encoding: %s", got)
	}
}

func TestDecodeHex32(t *testing.T) {
	// Round trip: encode, decode, same bytes.
	var b [32]byte
	for i := 0; i < 32; i++ {
		b[i] = byte(i*7 + 3)
	}
	got, ok := decodeHex32(hex32(b))
	if !ok {
		t.Fatal("a valid 64-char hex string must decode")
	}
	if got != b {
		t.Fatalf("round trip changed bytes: %v != %v", got, b)
	}

	// Upper case is the same number.
	up, ok := decodeHex32(strings.ToUpper(hex32(b)))
	if !ok || up != b {
		t.Fatal("upper-case hex must decode to the same bytes")
	}

	// Rejections. Each of these is a mistake a client can actually make.
	bad := []string{
		"",
		hex32(b)[:63],        // one character short
		hex32(b) + "0",       // one character long
		"zz" + hex32(b)[2:],  // not hex
		"0x" + hex32(b)[:62], // prefixed, 66 chars
	}
	for _, s := range bad {
		if _, ok := decodeHex32(s); ok {
			t.Fatalf("decodeHex32 accepted %q", s)
		}
	}
}

func TestJSONEscapesQuotes(t *testing.T) {
	got := jsonStr(`a "b" \ c`)
	want := `"a \"b\" \\ c"`
	if got != want {
		t.Fatalf("got %s, want %s", got, want)
	}
}

// Mutator tests. A crossing test takes `cur realm` first and the harness
// supplies it; testing.SetRealm picks the caller and testing.SetHeight moves
// the one clock the realm reads. Reset the store because tests share it.

var (
	alice = address("g1alice")
	bob   = address("g1bob")
)

func reset() {
	pools = nil
	nextID = 0
}

func TestMutatorsRequireAValidOpenPool(cur realm, t *testing.T) {
	reset()
	testing.SetHeight(100)
	testing.SetRealm(testing.NewUserRealm(alice))

	id, err := Create(cross(cur), "test pool", 200, 2)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if id != 0 {
		t.Fatalf("first pool id = %d, want 0", id)
	}

	if _, err := Create(cross(cur), "   ", 200, 1); err == nil {
		t.Fatal("a blank title must be refused")
	}
	if _, err := Create(cross(cur), "late", 100, 1); err == nil {
		t.Fatal("a close at the current height must be refused")
	}
	if _, err := Create(cross(cur), "no winners", 200, 0); err == nil {
		t.Fatal("zero winners must be refused")
	}

	if err := Enter(cross(cur), id); err != nil {
		t.Fatalf("Enter: %v", err)
	}
	if err := Enter(cross(cur), id); err == nil {
		t.Fatal("a second entry from one address must be refused")
	}
	if err := Enter(cross(cur), 7); err == nil {
		t.Fatal("entering a missing pool must be refused")
	}
}

func TestCommitRevealDrawAndVerify(cur realm, t *testing.T) {
	reset()
	testing.SetHeight(100)
	testing.SetRealm(testing.NewUserRealm(alice))

	id, err := Create(cross(cur), "draw", 200, 1)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if err := Enter(cross(cur), id); err != nil {
		t.Fatalf("Enter: %v", err)
	}

	var secret [32]byte
	secret[0] = 0x01
	secret[31] = 0xff
	secretHex := hex32(secret)
	commitHex := hex32(core.CommitOf(secret))

	if err := Commit(cross(cur), id, commitHex); err != nil {
		t.Fatalf("Commit: %v", err)
	}
	if err := Commit(cross(cur), id, commitHex); err == nil {
		t.Fatal("a second commitment must be refused")
	}

	// Bob enters but never commits, so he can never be eligible.
	testing.SetRealm(testing.NewUserRealm(bob))
	if err := Enter(cross(cur), id); err != nil {
		t.Fatalf("Enter bob: %v", err)
	}

	// Before the close: no reveal, no draw.
	if err := Reveal(cross(cur), id, secretHex); err == nil {
		t.Fatal("revealing before the close must be refused")
	}
	if err := Draw(cross(cur), id); err == nil {
		t.Fatal("drawing before the close must be refused")
	}

	// The close is a block height, and at it the reveal window opens.
	testing.SetHeight(200)

	testing.SetRealm(testing.NewUserRealm(alice))
	if err := Commit(cross(cur), id, commitHex); err == nil {
		t.Fatal("committing after the close must be refused")
	}
	wrong := hex32(core.Hash32([]byte("wrong secret")))
	if err := Reveal(cross(cur), id, wrong); err == nil {
		t.Fatal("a reveal that does not match the commitment must be refused")
	}
	if err := Reveal(cross(cur), id, secretHex); err != nil {
		t.Fatalf("Reveal: %v", err)
	}
	if err := Reveal(cross(cur), id, secretHex); err == nil {
		t.Fatal("a second reveal must be refused")
	}

	testing.SetRealm(testing.NewUserRealm(bob))
	if err := Reveal(cross(cur), id, secretHex); err == nil {
		t.Fatal("revealing without a commitment must be refused")
	}
	if err := Enter(cross(cur), id); err == nil {
		t.Fatal("entering after the close must be refused")
	}

	if err := Draw(cross(cur), id); err != nil {
		t.Fatalf("Draw: %v", err)
	}
	if !Verify(id) {
		t.Fatal("an honest draw must verify")
	}

	p := Pool(id)
	if p == nil || !p.Drawn {
		t.Fatal("the pool must be marked drawn")
	}
	if len(p.Winners) != 1 || p.Winners[0] != alice {
		t.Fatal("the only revealed entry must be the only winner")
	}
	if err := Draw(cross(cur), id); err == nil {
		t.Fatal("a second draw must be refused")
	}
}

func TestDrawNeedsAReveal(cur realm, t *testing.T) {
	reset()
	testing.SetHeight(100)
	testing.SetRealm(testing.NewUserRealm(alice))

	id, err := Create(cross(cur), "empty", 150, 1)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if err := Enter(cross(cur), id); err != nil {
		t.Fatalf("Enter: %v", err)
	}

	testing.SetHeight(150)
	if err := Draw(cross(cur), id); err == nil {
		t.Fatal("a pool with no reveals must not be drawable")
	}
	if Pool(id).Drawn {
		t.Fatal("a refused draw must not change state")
	}
}
