from api.security import is_within_media_root


def test_sibling_prefix_directory_is_rejected(tmp_path, settings):
    media = tmp_path / "media"
    evil = tmp_path / "media_evil"
    media.mkdir(); evil.mkdir()
    (media / "ok.pdf").write_bytes(b"x")
    (evil / "x.pdf").write_bytes(b"x")
    settings.MEDIA_ROOT = media
    assert is_within_media_root(media / "ok.pdf")
    assert not is_within_media_root(evil / "x.pdf")
    assert not is_within_media_root(media / ".." / "media_evil" / "x.pdf")
