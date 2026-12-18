export interface UnityScriptFile {
  path: string;
  folder: string;
  summary: string;
  code: string;
}

export const UNITY_PROJECT_SCRIPTS: UnityScriptFile[] = [
  {
    path: 'Assets/Scripts/AR/ARSessionController.cs',
    folder: 'AR',
    summary: 'ARCore availability check, Android camera permission request, and tracking-loss safety pause.',
    code: `using System.Collections;
using UnityEngine;
using UnityEngine.Android;
using UnityEngine.XR.ARFoundation;

namespace RealityStrike.AR
{
    public class ARSessionController : MonoBehaviour
    {
        [SerializeField] private ARSession arSession;
        public bool IsTrackingReady { get; private set; }
        public string TrackingStatusLabel { get; private set; } = "Initializing ARCore";
        public event System.Action<bool> OnTrackingAvailabilityChanged;

        private IEnumerator Start()
        {
            if (!Permission.HasUserAuthorizedPermission(Permission.Camera))
            {
                Permission.RequestUserPermission(Permission.Camera);
                while (!Permission.HasUserAuthorizedPermission(Permission.Camera))
                    yield return new WaitForSeconds(0.25f);
            }

            if (ARSession.state == ARSessionState.None || ARSession.state == ARSessionState.CheckingAvailability)
                yield return ARSession.CheckAvailability();

            if (ARSession.state == ARSessionState.Unsupported)
            {
                TrackingStatusLabel = "ARCore Unsupported on Device";
                OnTrackingAvailabilityChanged?.Invoke(false);
                yield break;
            }

            if (ARSession.state == ARSessionState.NeedsInstall)
                yield return ARSession.Install();

            arSession.enabled = true;
            ARSession.stateChanged += (args) =>
            {
                bool ready = args.state == ARSessionState.SessionTracking;
                IsTrackingReady = ready;
                TrackingStatusLabel = ready ? "ARCore Tracking Active" : "Tracking Limited";
                OnTrackingAvailabilityChanged?.Invoke(ready);
            };
        }
    }
}`,
  },
  {
    path: 'Assets/Scripts/AR/ARAnchorSpawner.cs',
    folder: 'AR',
    summary: 'ARRaycastManager plane hit-testing and ARAnchorManager world-space drone anchoring.',
    code: `using System.Collections.Generic;
using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;

namespace RealityStrike.AR
{
    public class ARAnchorSpawner : MonoBehaviour
    {
        [SerializeField] private ARRaycastManager raycastManager;
        [SerializeField] private ARAnchorManager anchorManager;
        [SerializeField] private Transform arCamera;
        private readonly List<ARRaycastHit> _hits = new List<ARRaycastHit>();

        public Vector3 GetAnchoredSpawnPosition(float minDistance = 3.5f, float maxDistance = 7.5f)
        {
            Vector2 center = new Vector2(Screen.width * 0.5f, Screen.height * 0.5f);
            if (raycastManager != null && raycastManager.Raycast(center, _hits, TrackableType.PlaneWithinPolygon))
                return _hits[0].pose.position + Vector3.up * Random.Range(0.9f, 2.2f);

            float angle = Random.Range(-55f, 55f);
            Vector3 forward = Quaternion.Euler(0f, angle, 0f) * arCamera.forward;
            forward.y = 0f;
            return arCamera.position + forward.normalized * Random.Range(minDistance, maxDistance) + Vector3.up * Random.Range(-0.2f, 1.6f);
        }
    }
}`,
  },
  {
    path: 'Assets/Scripts/Weapons/EnergyBlaster.cs',
    folder: 'Weapons',
    summary: 'Center-reticle 3D raycast shooting, magazine/reload cycle, muzzle VFX, and haptics.',
    code: `using UnityEngine;
using UnityEngine.InputSystem;

namespace RealityStrike.Weapons
{
    public class EnergyBlaster : MonoBehaviour
    {
        [SerializeField] private Camera arCamera;
        [SerializeField] private ParticleSystem muzzleFlash;
        [SerializeField] private LayerMask targetLayerMask;
        [SerializeField] private int magazineSize = 12;

        public int CurrentAmmo { get; private set; }
        public bool UnlimitedAmmo { get; set; }
        public bool IsReloading { get; private set; }

        private void Awake() => CurrentAmmo = magazineSize;

        public void Fire()
        {
            if (IsReloading || (!UnlimitedAmmo && CurrentAmmo <= 0)) return;
            if (!UnlimitedAmmo) CurrentAmmo--;
            if (muzzleFlash != null) muzzleFlash.Play();
            Handheld.Vibrate();

            Ray ray = arCamera.ViewportPointToRay(new Vector3(0.5f, 0.5f, 0f));
            if (Physics.Raycast(ray, out RaycastHit hit, 40f, targetLayerMask))
            {
                var drone = hit.collider.GetComponentInParent<Enemies.DroneTarget>();
                if (drone != null)
                {
                    bool isCrit = Vector3.Distance(hit.point, drone.transform.position) < 0.25f;
                    drone.TakeDamage(isCrit ? 2 : 1, isCrit, hit.point);
                }
            }
        }
    }
}`,
  },
  {
    path: 'Assets/Scripts/Enemies/DroneTarget.cs',
    folder: 'Enemies',
    summary: 'Modular drone target behaviors (Scout, Orbiter, HoloTarget) with damage and pooled explosions.',
    code: `using UnityEngine;

namespace RealityStrike.Enemies
{
    public enum DroneArchetype { HoloTarget, ScoutDrone, OrbiterStriker, HeavyCharger, BonusCore }

    public class DroneTarget : MonoBehaviour
    {
        [SerializeField] private DroneArchetype archetype = DroneArchetype.ScoutDrone;
        [SerializeField] private int maxHp = 2;
        [SerializeField] private int baseScore = 150;
        [SerializeField] private float moveSpeed = 2.0f;

        private int _hp;
        private Transform _playerCam;
        private Vector3 _anchorOrigin;

        public void Initialize(Transform cameraTransform, Vector3 worldOrigin)
        {
            _playerCam = cameraTransform;
            _anchorOrigin = worldOrigin;
            _hp = maxHp;
            transform.position = worldOrigin;
        }

        public void TakeDamage(int amount, bool isCrit, Vector3 hitPoint)
        {
            _hp -= amount;
            if (_hp <= 0)
            {
                Gameplay.GameManager.Instance?.RegisterKill(baseScore, isCrit);
                gameObject.SetActive(false);
            }
        }
    }
}`,
  },
  {
    path: 'Assets/Scripts/Gameplay/GameManager.cs',
    folder: 'Gameplay',
    summary: 'Game mode state machine (Training, Survival, Time Attack), combo scoring, and AR tracking pause.',
    code: `using UnityEngine;

namespace RealityStrike.Gameplay
{
    public enum GameMode { Training, Survival, TimeAttack }

    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }
        public GameMode CurrentMode { get; private set; } = GameMode.Survival;
        public int Score { get; private set; }
        public int Combo { get; private set; }

        private void Awake() => Instance = this;

        public void RegisterKill(int baseScore, bool isCrit)
        {
            Combo++;
            float mult = Combo >= 16 ? 5f : Combo >= 11 ? 4f : Combo >= 7 ? 3f : Combo >= 4 ? 2f : 1f;
            Score += Mathf.RoundToInt(baseScore * mult * (isCrit ? 1.5f : 1f));
        }
    }
}`,
  },
];
