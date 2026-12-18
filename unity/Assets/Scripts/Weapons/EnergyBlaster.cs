using UnityEngine;
using UnityEngine.InputSystem;

namespace RealityStrike.Weapons
{
    /// <summary>
    /// Center-crosshair AR raycast energy blaster with pooled projectiles,
    /// recoil kick, reload sequence, and Android haptic feedback.
    /// </summary>
    public class EnergyBlaster : MonoBehaviour
    {
        [Header("References")]
        [SerializeField] private Camera arCamera;
        [SerializeField] private Transform muzzlePoint;
        [SerializeField] private ParticleSystem muzzleFlash;
        [SerializeField] private LayerMask targetLayerMask;
        [SerializeField] private AudioSource audioSource;
        [SerializeField] private AudioClip fireClip;
        [SerializeField] private AudioClip reloadClip;

        [Header("Stats")]
        [SerializeField] private int magazineSize = 12;
        [SerializeField] private float fireCooldown = 0.16f;
        [SerializeField] private float reloadDuration = 1.15f;
        [SerializeField] private float maxRange = 40f;

        public int CurrentAmmo { get; private set; }
        public bool UnlimitedAmmo { get; set; }
        public bool IsReloading { get; private set; }

        private float _cooldownTimer;
        private float _reloadTimer;

        private void Awake()
        {
            CurrentAmmo = magazineSize;
        }

        private void Update()
        {
            if (_cooldownTimer > 0f) _cooldownTimer -= Time.deltaTime;

            if (IsReloading)
            {
                _reloadTimer -= Time.deltaTime;
                if (_reloadTimer <= 0f)
                {
                    IsReloading = false;
                    CurrentAmmo = magazineSize;
                }
            }
        }

        public void OnFireInput(InputAction.CallbackContext ctx)
        {
            if (ctx.performed) Fire();
        }

        public void Fire()
        {
            if (IsReloading || _cooldownTimer > 0f) return;
            if (!UnlimitedAmmo && CurrentAmmo <= 0)
            {
                StartReload();
                return;
            }

            if (!UnlimitedAmmo) CurrentAmmo--;
            _cooldownTimer = fireCooldown;

            if (muzzleFlash != null) muzzleFlash.Play();
            if (audioSource != null && fireClip != null) audioSource.PlayOneShot(fireClip);
            Handheld.Vibrate();

            Ray ray = arCamera.ViewportPointToRay(new Vector3(0.5f, 0.5f, 0f));
            if (Physics.Raycast(ray, out RaycastHit hit, maxRange, targetLayerMask))
            {
                var drone = hit.collider.GetComponentInParent<Enemies.DroneTarget>();
                if (drone != null)
                {
                    bool isCrit = Vector3.Distance(hit.point, drone.transform.position) < 0.25f;
                    drone.TakeDamage(isCrit ? 2 : 1, isCrit, hit.point);
                }
            }
        }

        public void StartReload()
        {
            if (UnlimitedAmmo || IsReloading || CurrentAmmo >= magazineSize) return;
            IsReloading = true;
            _reloadTimer = reloadDuration;
            if (audioSource != null && reloadClip != null) audioSource.PlayOneShot(reloadClip);
        }
    }
}
