using System.Collections.Generic;
using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;

namespace RealityStrike.AR
{
    /// <summary>
    /// Uses ARPlaneManager & ARRaycastManager to anchor virtual drones
    /// and targets firmly in real-world 3D space.
    /// </summary>
    public class ARAnchorSpawner : MonoBehaviour
    {
        [SerializeField] private ARRaycastManager raycastManager;
        [SerializeField] private ARAnchorManager anchorManager;
        [SerializeField] private ARPlaneManager planeManager;
        [SerializeField] private Transform arCamera;

        private readonly List<ARRaycastHit> _hits = new List<ARRaycastHit>();
        private readonly List<ARAnchor> _activeAnchors = new List<ARAnchor>();

        public Vector3 GetAnchoredSpawnPosition(float minDistance = 3.5f, float maxDistance = 7.5f)
        {
            Vector2 screenCenter = new Vector2(Screen.width * 0.5f, Screen.height * 0.5f);
            if (raycastManager != null && raycastManager.Raycast(screenCenter, _hits, TrackableType.PlaneWithinPolygon))
            {
                Pose hitPose = _hits[0].pose;
                Vector3 elevated = hitPose.position + Vector3.up * Random.Range(0.9f, 2.2f);
                return elevated;
            }

            // Fallback relative to real-world AR camera pose if planes are still scanning
            float angle = Random.Range(-55f, 55f);
            Vector3 forward = Quaternion.Euler(0f, angle, 0f) * arCamera.forward;
            forward.y = 0f;
            forward.Normalize();
            return arCamera.position + forward * Random.Range(minDistance, maxDistance) + Vector3.up * Random.Range(-0.2f, 1.6f);
        }

        public ARAnchor AttachWorldAnchor(GameObject targetObj, Pose pose)
        {
            if (anchorManager == null) return null;
            var anchor = anchorManager.AttachAnchor(null, pose);
            if (anchor != null)
            {
                targetObj.transform.SetParent(anchor.transform, true);
                _activeAnchors.Add(anchor);
            }
            return anchor;
        }
    }
}
