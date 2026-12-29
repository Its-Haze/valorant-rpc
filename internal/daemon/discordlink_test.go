package daemon

import (
	"context"
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/rs/zerolog"

	"github.com/its-haze/valorant-rpc/internal/riotclient"
)

type fakeLinkTransport struct {
	status     int
	body       string
	err        error
	subscribes int
	handler    riotclient.Handler
}

func (f *fakeLinkTransport) Get(_ context.Context, path string) (*http.Response, error) {
	if f.err != nil {
		return nil, f.err
	}
	if path != discordLinkPath {
		return nil, errors.New("unexpected path " + path)
	}
	return &http.Response{StatusCode: f.status, Body: io.NopCloser(strings.NewReader(f.body))}, nil
}

func (f *fakeLinkTransport) Subscribe(_ string, h riotclient.Handler) error {
	f.subscribes++
	f.handler = h
	return nil
}

func TestDiscordLink_ReadsAndFollowsTheLink(t *testing.T) {
	transport := &fakeLinkTransport{status: 200, body: `{"available":true,"linked":true,"visible":false}`}
	link := NewDiscordLink(transport, zerolog.Nop())
	source, _, _ := newTestSource(t, &fakeConnector{})
	source.link = link

	if err := source.Connect(); err != nil {
		t.Fatal(err)
	}
	if !link.Linked() {
		t.Fatal("a linked account was not reported on connect")
	}

	transport.handler(riotclient.Event{Data: []byte(`{"linked":false}`)})
	if link.Linked() {
		t.Fatal("removing the link was not picked up")
	}
	transport.handler(riotclient.Event{Data: []byte(`{"linked":true}`)})

	if err := source.Disconnect(); err != nil {
		t.Fatal(err)
	}
	if link.Linked() {
		t.Fatal("the link state outlived the connection")
	}

	if err := source.Connect(); err != nil {
		t.Fatal(err)
	}
	if transport.subscribes != 1 {
		t.Fatalf("subscribed %d times, want once across reconnects", transport.subscribes)
	}
}

func TestDiscordLink_AFailedReadNeverStopsTheConnection(t *testing.T) {
	for name, transport := range map[string]*fakeLinkTransport{
		"unreachable": {err: errors.New("x")},
		"missing":     {status: 404, body: `{}`},
		"not json":    {status: 200, body: "nope"},
	} {
		source, _, _ := newTestSource(t, &fakeConnector{})
		source.link = NewDiscordLink(transport, zerolog.Nop())
		if err := source.Connect(); err != nil {
			t.Errorf("%s: Connect = %v", name, err)
		}
		if source.link.Linked() {
			t.Errorf("%s: reported as linked", name)
		}
	}
}
