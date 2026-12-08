package tesserae

import (
	"strings"
	"testing"

	"gno.land/p/tesserae/core/v0"
)

// Render is the deployment link. A wrong link shape is a 404 for every
// judge, so the routing is checked here rather than by eye on gnoweb.
func TestRenderUsesGnowebPaths(cur realm, t *testing.T) {
	reset()
	testing.SetHeight(1000)
	testing.SetRealm(testing.NewUserRealm(alice))

	id, err := Create(cross(cur), "Rendered pool", 1100, 1)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if err := Enter(cross(cur), id); err != nil {
		t.Fatalf("Enter: %v", err)
	}
	var secret [32]byte
	secret[0] = 7
	if err := Commit(cross(cur), id, hex32(core.CommitOf(secret))); err != nil {
		t.Fatalf("Commit: %v", err)
	}

	testing.SetHeight(1100)
	if err := Reveal(cross(cur), id, hex32(secret)); err != nil {
		t.Fatalf("Reveal: %v", err)
	}
	if err := Draw(cross(cur), id); err != nil {
		t.Fatalf("Draw: %v", err)
	}

	index := Render("")
	if strings.Contains(index, "/pool/") {
		t.Fatal("the index must not link to /pool: gnoweb routes render sub-paths after a colon")
	}
	link := "/" + strings.TrimPrefix(realmPath, "gno.land/") + ":pool/0"
	if !strings.Contains(index, link) {
		t.Fatalf("the index must link to %s, got:\n%s", link, index)
	}

	pool := Render("pool/0")
	if !strings.Contains(pool, link+"/proof") {
		t.Fatal("the drawn pool must link to its proof page")
	}
	if !strings.Contains(pool, "Recompute this draw") {
		t.Fatal("the drawn pool must offer the recompute link")
	}

	proof := Render("pool/0/proof")
	if !strings.Contains(proof, "**It matches.**") {
		t.Fatal("an honest draw must say it matches on its proof page")
	}
	if !strings.Contains(proof, "Back to the pool") {
		t.Fatal("the proof page must link back to the pool")
	}

	if !strings.Contains(Render("pool/99"), "No such pool") {
		t.Fatal("a missing pool must render a clear message")
	}
	if !strings.Contains(Render("nope"), "Unknown page") {
		t.Fatal("an unknown route must render a clear message")
	}
}
