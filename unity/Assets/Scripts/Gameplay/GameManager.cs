using UnityEngine;

namespace RealityStrike.Gameplay
{
    public enum GameMode { Training, Survival, TimeAttack }

    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }

        [SerializeField] private AR.ARSessionController arSessionController;
        [SerializeField] private Weapons.EnergyBlaster blaster;

        public GameMode CurrentMode { get; private set; } = GameMode.Survival;
        public int Score { get; private set; }
        public int Combo { get; private set; }
        public int Health { get; private set; } = 100;
        public bool IsPaused { get; private set; }

        private float _comboTimer;

        private void Awake()
        {
            Instance = this;
        }

        private void OnEnable()
        {
            if (arSessionController != null)
                arSessionController.OnTrackingAvailabilityChanged += HandleTrackingChanged;
        }

        private void OnDisable()
        {
            if (arSessionController != null)
                arSessionController.OnTrackingAvailabilityChanged -= HandleTrackingChanged;
        }

        private void HandleTrackingChanged(bool isReady)
        {
            // Safety requirement: pause active gameplay when AR tracking becomes unreliable
            if (!isReady && !IsPaused) SetPaused(true);
        }

        public void StartMatch(GameMode mode)
        {
            CurrentMode = mode;
            Score = 0;
            Combo = 0;
            Health = 100;
            blaster.UnlimitedAmmo = (mode == GameMode.Training);
            SetPaused(false);
        }

        public void SetPaused(bool paused)
        {
            IsPaused = paused;
            Time.timeScale = paused ? 0f : 1f;
        }

        public void RegisterKill(int baseScore, bool isCrit)
        {
            Combo++;
            _comboTimer = 4f;
            float mult = Combo >= 16 ? 5f : Combo >= 11 ? 4f : Combo >= 7 ? 3f : Combo >= 4 ? 2f : 1f;
            Score += Mathf.RoundToInt(baseScore * mult * (isCrit ? 1.5f : 1f));
        }

        private void Update()
        {
            if (_comboTimer > 0f)
            {
                _comboTimer -= Time.deltaTime;
                if (_comboTimer <= 0f) Combo = 0;
            }
        }
    }
}
