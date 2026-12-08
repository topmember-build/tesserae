package core

import "testing"

// These tests touch no chain state, so they need no caller mocking.
// If they pass, the fairness logic is sound. Run: gno test ./gno.land/p/tesserae/core

func a(s string) address { return address(s) }

func TestCommitBindsReveal(t *testing.T) {
	reveal := Hash32([]byte("my secret"))
	commit := CommitOf(reveal)

	if commit != Hash32(reveal[:]) {
		t.Fatal("commit must be the hash of the reveal")
	}
	other := Hash32([]byte("someone else's secret"))
	if commit == CommitOf(other) {
		t.Fatal("different secrets must not collide in this test")
	}
}

func TestSeedIsOrderSensitive(t *testing.T) {
	r1 := Hash32([]byte("one"))
	r2 := Hash32([]byte("two"))

	if SeedFrom([][32]byte{r1, r2}) == SeedFrom([][32]byte{r2, r1}) {
		t.Fatal("seed must depend on entry order")
	}
}

func TestSeedChangesWhenAnyRevealChanges(t *testing.T) {
	base := [][32]byte{Hash32([]byte("a")), Hash32([]byte("b"))}
	tampered := [][32]byte{Hash32([]byte("a")), Hash32([]byte("c"))}

	if SeedFrom(base) == SeedFrom(tampered) {
		t.Fatal("changing one reveal must change the seed")
	}
}

func TestSelectIsDeterministic(t *testing.T) {
	seed := Hash32([]byte("seed"))
	addrs := []address{a("g1alice"), a("g1bob"), a("g1carol"), a("g1dave")}

	first := Select(seed, addrs, 2)
	second := Select(seed, addrs, 2)

	if len(first) != 2 {
		t.Fatalf("expected 2 winners, got %d", len(first))
	}
	for i := range first {
		if first[i] != second[i] {
			t.Fatal("same inputs must produce the same winners")
		}
	}
}

func TestSelectHasNoDuplicates(t *testing.T) {
	seed := Hash32([]byte("seed"))
	addrs := []address{a("g1a"), a("g1b"), a("g1c"), a("g1d"), a("g1e")}

	winners := Select(seed, addrs, 5)
	seen := map[address]bool{}
	for _, w := range winners {
		if seen[w] {
			t.Fatal("an address must not win twice")
		}
		seen[w] = true
	}
	if len(winners) != 5 {
		t.Fatalf("expected everyone to win when k == n, got %d", len(winners))
	}
}

func TestSelectClampsK(t *testing.T) {
	seed := Hash32([]byte("seed"))
	addrs := []address{a("g1a"), a("g1b")}

	if got := Select(seed, addrs, 9); len(got) != 2 {
		t.Fatalf("k above n must clamp to n, got %d", len(got))
	}
	if got := Select(seed, addrs, 0); len(got) != 0 {
		t.Fatalf("k of zero must select nobody, got %d", len(got))
	}
}

func TestWinnerDependsOnSeed(t *testing.T) {
	addrs := []address{a("g1alice"), a("g1bob"), a("g1carol"), a("g1dave"), a("g1erin")}

	seen := map[address]bool{}
	for i := 0; i < 32; i++ {
		seed := Hash32([]byte{byte(i)})
		seen[Select(seed, addrs, 1)[0]] = true
	}
	if len(seen) < 2 {
		t.Fatal("different seeds should not always pick the same winner")
	}
}

func TestVerifyAcceptsHonestResult(t *testing.T) {
	seed := Hash32([]byte("seed"))
	addrs := []address{a("g1a"), a("g1b"), a("g1c")}
	winners := Select(seed, addrs, 1)

	if !Verify(seed, addrs, 1, winners) {
		t.Fatal("honest result must verify")
	}
}

func TestVerifyRejectsTampering(t *testing.T) {
	seed := Hash32([]byte("seed"))
	addrs := []address{a("g1a"), a("g1b"), a("g1c")}
	winners := Select(seed, addrs, 1)

	// Swap in a different winner.
	forged := []address{}
	for _, x := range addrs {
		if x != winners[0] {
			forged = append(forged, x)
			break
		}
	}
	if Verify(seed, addrs, 1, forged) {
		t.Fatal("a forged winner must not verify")
	}

	// Swap in a different seed. Any two seeds can agree by chance, so
	// pick one that actually ranks someone else first before asserting.
	other := Hash32([]byte("other"))
	found := false
	for i := 0; i < 64 && !found; i++ {
		cand := Hash32([]byte{byte(i)})
		if Select(cand, addrs, 1)[0] != winners[0] {
			other = cand
			found = true
		}
	}
	if !found {
		t.Fatal("expected another seed to rank a different address first")
	}
	if Verify(other, addrs, 1, winners) {
		t.Fatal("a different seed must not verify")
	}

	// Remove the winner from the eligible list. A draw cannot name
	// someone who was not eligible.
	short := []address{}
	for _, x := range addrs {
		if x != winners[0] {
			short = append(short, x)
		}
	}
	if Verify(seed, short, 1, winners) {
		t.Fatal("a winner who is not eligible must not verify")
	}
}
