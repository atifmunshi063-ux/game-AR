using System.Collections;
using UnityEngine;
using UnityEngine.Android;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;

namespace RealityStrike.AR
{
    /// <summary>
    /// Manages live ARCore session initialization, camera permissions,
    /// ARCore compatibility checking, and tracking-loss pauses.
    /// </summary>
    public class ARSessionController : MonoBehaviour
    {
        [Header("AR Foundation References")]
        [SerializeField] private ARSession arSession;
        [SerializeField] private ARCameraManager arCameraManager;
        [SerializeField] private ARPlaneManager arPlaneManager;

        [Header("Tracking State")]
        public bool IsTrackingReady { get; private set; }
        public string TrackingStatusLabel { get; private set; } = "Initializing ARCore";

        public event System.Action<bool> OnTrackingAvailabilityChanged;

        private IEnumerator Start()
        {
            if (!Permission.HasUserAuthorizedPermission(Permission.Camera))
            {
                Permission.RequestUserPermission(Permission.Camera);
                while (!Permission.HasUserAuthorizedPermission(Permission.Camera))
                {
                    TrackingStatusLabel = "Awaiting Camera Permission";
                    yield return new WaitForSeconds(0.25f);
                }
            }

            if (ARSession.state == ARSessionState.None || ARSession.state == ARSessionState.CheckingAvailability)
            {
                yield return ARSession.CheckAvailability();
            }

            if (ARSession.state == ARSessionState.Unsupported)
            {
                IsTrackingReady = false;
                TrackingStatusLabel = "ARCore Unsupported on Device";
                OnTrackingAvailabilityChanged?.Invoke(false);
                yield break;
            }

            if (ARSession.state == ARSessionState.NeedsInstall)
            {
                yield return ARSession.Install();
            }

            arSession.enabled = true;
            ARSession.stateChanged += HandleARStateChanged;
        }

        private void OnDestroy()
        {
            ARSession.stateChanged -= HandleARStateChanged;
        }

        private void HandleARStateChanged(ARSessionStateChangedEventArgs args)
        {
            switch (args.state)
            {
                case ARSessionState.SessionTracking:
                    IsTrackingReady = true;
                    TrackingStatusLabel = "ARCore Tracking Active";
                    OnTrackingAvailabilityChanged?.Invoke(true);
                    break;
                case ARSessionState.SessionInitializing:
                    IsTrackingReady = false;
                    TrackingStatusLabel = "Scanning Surfaces";
                    OnTrackingAvailabilityChanged?.Invoke(false);
                    break;
                default:
                    IsTrackingReady = false;
                    TrackingStatusLabel = "Tracking Limited";
                    OnTrackingAvailabilityChanged?.Invoke(false);
                    break;
            }
        }
    }
}
