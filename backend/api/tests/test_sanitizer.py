from api.security import sanitize_html


def test_entity_encoded_tags_stay_text():
    out = sanitize_html("&lt;img src=x onerror=alert(1)&gt;")
    assert "<img" not in out
    assert "&lt;img" in out


def test_quote_injection_in_attribute_is_neutralised():
    out = sanitize_html("<p class='a\" onmouseover=\"alert(1)'>hi</p>")
    assert " onmouseover=" not in out
    assert out.startswith("<p") and out.count('"') in (0, 2)


def test_script_and_style_content_removed():
    out = sanitize_html("<p>a</p><script>alert(1)</script><style>p{}</style>")
    assert "alert" not in out and "p{}" not in out


def test_event_handlers_and_js_urls_removed():
    out = sanitize_html('<p onclick="x()" style="background:url(javascript:alert(1))">t</p>')
    assert "onclick" not in out and "javascript" not in out


def test_allowed_formatting_preserved():
    out = sanitize_html('<p style="text-align: center">A <strong>b</strong></p><ul><li>x</li></ul>')
    assert out == '<p style="text-align: center">A <strong>b</strong></p><ul><li>x</li></ul>'


def test_unclosed_tags_are_closed():
    assert sanitize_html("<p><strong>x") == "<p><strong>x</strong></p>"
