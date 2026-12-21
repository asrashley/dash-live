#############################################################################
#
#   Licensed under the Apache License, Version 2.0 (the "License");
#   you may not use this file except in compliance with the License.
#   You may obtain a copy of the License at
#
#       http://www.apache.org/licenses/LICENSE-2.0
#
#   Unless required by applicable law or agreed to in writing, software
#   distributed under the License is distributed on an "AS IS" BASIS,
#   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
#   See the License for the specific language governing permissions and
#   limitations under the License.
#
#############################################################################
#
#  Project Name        :    Simulated MPEG DASH service
#
#  Author              :    Alex Ashley
#
#############################################################################
import logging
import unittest

import flask

from dashlive.server import models
from dashlive.server.requesthandler.csrf import CsrfTokenCollectionJson
from dashlive.server.requesthandler.multi_period_streams import MultiPeriodStreamData
from dashlive.server.requesthandler.user_management import LoginResponseJson

from .mixins.check_manifest import DashManifestCheckMixin
from .mixins.flask_base import FlaskTestBase
from .mixins.stream_fixtures import BBB_FIXTURE, MPS_FIXTURE

class MultiPeriodTests(FlaskTestBase, DashManifestCheckMixin):
    def test_delete_stream(self) -> None:
        self.setup_multi_period_stream(MPS_FIXTURE)
        with self.app.app_context():
            num_content_types: int = models.ContentType.count()
            self.assertGreaterThan(num_content_types, 0)
            num_files: int = models.MediaFile.count()
            self.assertGreaterThan(num_files, 0)
            num_streams: int = models.Stream.count()
            self.assertGreaterThan(num_streams, 0)
            self.assertGreater(models.Period.count(), 0)
            mps: models.MultiPeriodStream | None = models.MultiPeriodStream.get(
                name=MPS_FIXTURE.name)
            assert mps is not None
            models.db.session.delete(mps)
            models.db.session.commit()
            self.assertEqual(models.ContentType.count(), num_content_types)
            self.assertEqual(models.MediaFile.count(), num_files)
            self.assertEqual(models.Stream.count(), num_streams)
            self.assertEqual(models.AdaptationSet.count(), 0)
            self.assertEqual(models.Period.count(), 0)
            self.assertEqual(models.MultiPeriodStream.count(), 0)

    def test_generated_manifest_against_fixture_vod(self) -> None:
        self.setup_multi_period_stream(MPS_FIXTURE)
        self.check_generated_manifest_against_fixture(
            'hand_made.mpd', mode='vod', acodec='mp4a', encrypted=False,
            now="2023-10-25T07:56:58Z", mps_name=MPS_FIXTURE.name)

    def test_generated_manifest_against_fixture_live(self) -> None:
        self.setup_multi_period_stream(MPS_FIXTURE)
        self.check_generated_manifest_against_fixture(
            'hand_made.mpd', mode='live', acodec='mp4a', encrypted=False,
            now="2024-10-07T00:03:00Z", mps_name=MPS_FIXTURE.name,
            start="2024-10-07T00:00:00Z")

    async def test_vod(self):
        self.setup_multi_period_stream(MPS_FIXTURE)
        await self.check_a_manifest_using_major_options(
            filename='hand_made.mpd',
            mode='vod',
            mps_name=MPS_FIXTURE.name,
            simplified=True,
            debug=False,
            check_media=True)

    async def test_live(self):
        self.setup_multi_period_stream(MPS_FIXTURE)
        await self.check_a_manifest_using_major_options(
            filename='hand_made.mpd',
            mode='live',
            mps_name=MPS_FIXTURE.name,
            debug=False,
            simplified=True)

    def test_add_stream(self) -> None:
        self.setup_media()
        with self.app.app_context():
            stream = models.Stream.get(directory=BBB_FIXTURE.name)
            assert stream is not None
        login: LoginResponseJson = self.login_user(is_admin=True)
        req = self.client.get(
            flask.url_for("api-refresh-csrf-tokens"),
            headers={
                'Authorization': f"Bearer {login['accessToken']['jwt']}",
            })
        self.assert200(req)
        csrf_tokens: CsrfTokenCollectionJson = req.json["csrfTokens"]
        client_request: MultiPeriodStreamData = {
            "csrf_token": csrf_tokens['streams'],
            "modified": True,
            "name": "audio",
            "options": {},
            "periods": [{
                "duration": "PT25.04S",
                "new": True,
                "ordering": 1,
                "parent": None,
                "pid": "p1",
                "pk": None,
                "start": "",
                "stream": stream.pk,
                "tracks": [{
                    "clearBitrates": 8,
                    "codec_fourcc": "avc1",
                    "content_type": "video",
                    "enabled": True,
                    "encrypted": False,
                    "encryptedBitrates": 0,
                    "lang": None,
                    "role": "main",
                    "track_id": 1
                }, {
                    "clearBitrates": 1,
                    "codec_fourcc": "mp4a",
                    "content_type": "audio",
                    "enabled": True,
                    "encrypted": False,
                    "encryptedBitrates": 0,
                    "lang": None,
                    "role": "main",
                    "track_id": 2
                }]
            }],
            "pk": None,
            "title": "test add a stream",
        }

        url = flask.url_for('api-add-mps')
        req = self.client.put(url, json=client_request, headers={
            'Authorization': f"Bearer {login['accessToken']['jwt']}",
        })
        self.assert200(req)
        new_mps = req.json
        self.assertEqual(new_mps["errors"], [])
        self.assertTrue(new_mps["success"])
        with self.app.app_context():
            mps = models.MultiPeriodStream.get(pk=new_mps["model"]["pk"])
            self.assertIsNotNone(mps)


if __name__ == "__main__":
    logging.basicConfig()
    logging.getLogger().setLevel(logging.DEBUG)
    unittest.main()
