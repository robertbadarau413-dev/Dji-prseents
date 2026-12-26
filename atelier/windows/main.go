// Varianta mică: atelierul stă în program și se deschide într-o fereastră Edge proprie. Merge fără internet.
package main

import (
	"embed"
	"io/fs"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync/atomic"
	"time"
)

//go:embed app
var files embed.FS

const (
	addr = "127.0.0.1:47813" // adresă fixă, ca să se păstreze buildul și bifele
	home = "http://" + addr
	csp  = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
	// linkurile magazinelor merg în browserul obișnuit; pagina anunță cât timp e deschisă
	script = `addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="https://"]');if(a){e.preventDefault();fetch('/deschide',{method:'POST',body:a.href})}},true);
const p=()=>fetch('/viu',{method:'POST'}).catch(()=>{});p();setInterval(p,20000);addEventListener('pageshow',p);addEventListener('pagehide',()=>navigator.sendBeacon('/gata'));`
)

var deadline atomic.Int64

func alive(d time.Duration) { deadline.Store(time.Now().Add(d).UnixNano()) }

func handler(open func(string)) http.Handler {
	root, _ := fs.Sub(files, "app")
	static := http.FileServer(http.FS(root))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != addr { // doar fereastra noastră, nu alte site-uri
			http.Error(w, "", http.StatusForbidden)
			return
		}
		h := w.Header()
		h.Set("X-Atelier", "1")
		h.Set("Content-Security-Policy", csp)
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Cache-Control", "no-cache")
		if r.Method == http.MethodPost {
			if r.Header.Get("Origin") != home {
				http.Error(w, "", http.StatusForbidden)
				return
			}
			switch r.URL.Path {
			case "/viu":
				alive(3 * time.Minute)
			case "/gata":
				alive(8 * time.Second)
			case "/deschide":
				b := make([]byte, 2048)
				n, _ := r.Body.Read(b)
				if u, err := url.Parse(string(b[:n])); err == nil && u.Scheme == "https" && u.Host != "" {
					open(u.String())
				}
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}
		switch {
		case r.URL.Path == "/fereastra.js":
			h.Set("Content-Type", "text/javascript; charset=utf-8")
			w.Write([]byte(script))
		case r.URL.Path == "/":
			b, _ := files.ReadFile("app/index.html")
			h.Set("Content-Type", "text/html; charset=utf-8")
			w.Write([]byte(strings.Replace(string(b), "</head>", `<link rel="icon" href="icon.png"><script src="fereastra.js"></script></head>`, 1)))
		default:
			for ext, t := range map[string]string{".js": "text/javascript; charset=utf-8", ".json": "application/json", ".webp": "image/webp", ".woff2": "font/woff2", ".css": "text/css; charset=utf-8", ".png": "image/png"} {
				if strings.HasSuffix(r.URL.Path, ext) {
					h.Set("Content-Type", t)
				}
			}
			static.ServeHTTP(w, r)
		}
	})
}

func browser() string {
	for _, rel := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
		for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "LocalAppData"} {
			if d := os.Getenv(env); d != "" {
				if p := filepath.Join(d, rel); exists(p) {
					return p
				}
			}
		}
	}
	return ""
}

func exists(p string) bool { _, err := os.Stat(p); return err == nil }

func openDefault(u string) { exec.Command("rundll32", "url.dll,FileProtocolHandler", u).Start() }

func window() {
	b, dir := browser(), os.Getenv("LocalAppData")
	if b == "" || dir == "" || exec.Command(b, "--app="+home+"/", "--user-data-dir="+filepath.Join(dir, "AtelierDronaFPV"), "--window-size=1360,860", "--no-first-run", "--no-default-browser-check", "--disable-background-mode", "--disable-sync").Start() != nil {
		openDefault(home + "/")
	}
}

func main() {
	l, err := net.Listen("tcp", addr)
	if err != nil { // e deja pornit: mai deschide doar fereastra
		if r, e := (&http.Client{Timeout: 2 * time.Second}).Get(home + "/"); e == nil && r.Header.Get("X-Atelier") == "1" {
			window()
		}
		return
	}
	alive(3 * time.Minute)
	go http.Serve(l, handler(openDefault))
	if len(os.Args) < 2 || os.Args[1] != "--doar-server" {
		window()
	}
	for time.Now().UnixNano() < deadline.Load() {
		time.Sleep(time.Second)
	}
}
