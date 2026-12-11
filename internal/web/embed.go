// Package web embeds the built single-page application.
package web

import (
	"embed"
	"io/fs"
)

//go:embed all:dist
var dist embed.FS

// Dist returns the embedded SPA build rooted at its own directory.
func Dist() fs.FS {
	sub, err := fs.Sub(dist, "dist")
	if err != nil {
		// The embed directive guarantees the directory exists; a failure here
		// means the binary was built without the embed tree.
		panic(err)
	}
	return sub
}
