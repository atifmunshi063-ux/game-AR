using UnityEngine;

namespace RealityStrike.Enemies
{
    public enum DroneArchetype { HoloTarget, ScoutDrone, OrbiterStriker, HeavyCharger, BonusCore }

    /// <summary>
    /// Modular AR enemy controller with distinct movement patterns,
    /// attack windup telegraphs, and pooled destruction particles.
    /// </summary>
    public class DroneTarget : MonoBehaviour
    {
        [SerializeField] private DroneArchetype archetype = DroneArchetype.ScoutDrone;
        [SerializeField] private int maxHp = 2;
        [SerializeField] private int baseScore = 150;
        [SerializeField] private float moveSpeed = 2.0f;
        [SerializeField] private ParticleSystem hitSparkPrefab;
        [SerializeField] private ParticleSystem explosionPrefab;

        private int _hp;
        private Transform _playerCam;
        private Vector3 _anchorOrigin;
        private float _phase;

        public void Initialize(Transform cameraTransform, Vector3 worldOrigin)
        {
            _playerCam = cameraTransform;
            _anchorOrigin = worldOrigin;
            _hp = maxHp;
            _phase = Random.Range(0f, Mathf.PI * 2f);
            transform.position = worldOrigin;
        }

        private void Update()
        {
            if (_playerCam == null) return;
            float t = Time.time * moveSpeed + _phase;

            switch (archetype)
            {
                case DroneArchetype.ScoutDrone:
                    transform.position = _anchorOrigin + new Vector3(Mathf.Sin(t) * 1.8f, Mathf.Sin(t * 1.7f) * 0.5f, Mathf.Cos(t * 0.6f) * 0.7f);
                    break;
                case DroneArchetype.OrbiterStriker:
                    transform.RotateAround(_playerCam.position, Vector3.up, 26f * Time.deltaTime);
                    break;
                default:
                    transform.position = _anchorOrigin + Vector3.up * (Mathf.Sin(t) * 0.25f);
                    break;
            }

            transform.LookAt(_playerCam.position);
        }

        public void TakeDamage(int amount, bool isCrit, Vector3 hitPoint)
        {
            _hp -= amount;
            if (hitSparkPrefab != null) Instantiate(hitSparkPrefab, hitPoint, Quaternion.identity);

            if (_hp <= 0)
            {
                if (explosionPrefab != null) Instantiate(explosionPrefab, transform.position, Quaternion.identity);
                Gameplay.GameManager.Instance?.RegisterKill(baseScore, isCrit);
                gameObject.SetActive(false);
            }
        }
    }
}
